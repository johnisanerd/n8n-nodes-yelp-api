import { IExecuteFunctions, INodeExecutionData, NodeApiError } from 'n8n-workflow';
import { apiRequest, getResults, isUsedAsAiTool, pollRunStatus } from './genericFunctions';
import { ACTOR_IDS } from '../ApifyYelp.node';
import { buildActorInput, type OpKey } from '../ApifyYelp.properties';

const OPERATION_TO_KEY: Record<string, OpKey> = {
	searchBusinesses: 'search',
	getBusinessDetails: 'business',
	getReviews: 'reviews',
};

/**
 * Flatten the Actor's dataset items into one record per result, depending on
 * the operation: search pages hold `organic_results`, review pages hold
 * `reviews`, and business lookups hold a `place_results` object per item.
 */
function flattenResults(opKey: OpKey, items: any[]): Record<string, any>[] {
	const out: Record<string, any>[] = [];
	for (const item of items) {
		if (opKey === 'search') {
			const all = Array.isArray(item?.organic_results) ? item.organic_results : [];
			out.push(...all);
		} else if (opKey === 'reviews') {
			const all = Array.isArray(item?.reviews) ? item.reviews : [];
			out.push(...all);
		} else {
			const pr = item?.place_results;
			if (Array.isArray(pr)) out.push(...pr);
			else if (pr) out.push(pr);
		}
	}
	return out;
}

/**
 * Shape a single result into a compact, LLM-friendly object per operation.
 */
function simplify(opKey: OpKey, item: Record<string, any>): Record<string, any> {
	if (opKey === 'search') {
		return {
			title: item.title,
			categories: item.categories,
			snippet: item.snippet,
			openState: item.open_state,
			link: item.link,
			reviewsLink: item.reviews_link,
			placeIds: item.place_ids,
		};
	}
	if (opKey === 'reviews') {
		const user = (item.user ?? {}) as Record<string, any>;
		return {
			user: user.name ?? item.user,
			rating: item.rating,
			comment: item.comment,
			date: item.date,
			position: item.position,
		};
	}
	// business
	return {
		name: item.name,
		rating: item.rating,
		reviews: item.reviews,
		categories: item.categories,
		address: item.address,
		country: item.country,
		placeIds: item.place_ids,
	};
}

/**
 * Run the right Apify Actor for the selected operation, then shape the dataset
 * into one clean n8n item per result according to the chosen Output mode.
 */
export async function runActor(this: IExecuteFunctions, i: number): Promise<INodeExecutionData[]> {
	const operation = this.getNodeParameter('operation', i) as string;
	const opKey = OPERATION_TO_KEY[operation];
	if (!opKey) {
		throw new NodeApiError(this.getNode(), { message: `Unknown operation: ${operation}` });
	}

	const actorId = ACTOR_IDS[opKey];
	const input = buildActorInput(this, i, opKey);

	const run = await apiRequest.call(this, {
		method: 'POST',
		uri: `/v2/acts/${actorId}/runs`,
		body: input,
		qs: { waitForFinish: 0 },
	});
	if (!run?.data?.id) {
		throw new NodeApiError(this.getNode(), {
			message: 'Run ID not found after starting the Actor',
		});
	}

	const runId = run.data.id as string;
	const datasetId = run.data.defaultDatasetId as string;
	await pollRunStatus.call(this, runId);
	const items = await getResults.call(this, datasetId);

	const mode = isUsedAsAiTool(this.getNode().type)
		? 'simplified'
		: (this.getNodeParameter('output', i, 'simplified') as string);

	const results = flattenResults(opKey, items);
	const shaped = mode === 'raw' ? results : results.map((r) => simplify(opKey, r));
	return this.helpers.returnJsonArray(shaped);
}
