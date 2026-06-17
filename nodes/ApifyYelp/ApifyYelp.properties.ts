import { IExecuteFunctions, INodeProperties } from 'n8n-workflow';

export type OpKey = 'search' | 'business' | 'reviews';

/**
 * Build the Apify Actor input from node parameters for the selected operation.
 * Only the real Actor inputs are sent; the Output parameter shapes the data we
 * return. Optional fields are only sent when the user provides a value.
 */
export function buildActorInput(
	context: IExecuteFunctions,
	itemIndex: number,
	opKey: OpKey,
): Record<string, any> {
	if (opKey === 'search') {
		const input: Record<string, any> = {
			search_term: context.getNodeParameter('searchTerm', itemIndex, '') as string,
			location: context.getNodeParameter('location', itemIndex),
			sort_by: context.getNodeParameter('searchSortBy', itemIndex),
			max_pages: context.getNodeParameter('searchMaxPages', itemIndex),
		};
		const category = context.getNodeParameter('categoryFilter', itemIndex, '') as string;
		if (category) input.category_filter = category;
		return input;
	}

	if (opKey === 'business') {
		return {
			place_ids: [context.getNodeParameter('businessPlaceId', itemIndex)],
			full_menu: context.getNodeParameter('fullMenu', itemIndex),
		};
	}

	// reviews
	const input: Record<string, any> = {
		place_id: context.getNodeParameter('reviewsPlaceId', itemIndex),
		sort_by: context.getNodeParameter('reviewsSortBy', itemIndex),
		max_pages: context.getNodeParameter('reviewsMaxPages', itemIndex),
	};
	const rating = context.getNodeParameter('reviewsRating', itemIndex, '') as string;
	if (rating) input.rating = rating;
	return input;
}

const resourceProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'Get Business Details',
				value: 'getBusinessDetails',
				action: 'Get business details by place ID',
				description: 'Get full details for a business by its Yelp place ID',
			},
			{
				name: 'Get Reviews',
				value: 'getReviews',
				action: 'Get reviews for a business',
				description: 'Get reviews for a business by its Yelp place ID',
			},
			{
				name: 'Search Businesses',
				value: 'searchBusinesses',
				action: 'Search businesses by location',
				description: 'Search Yelp businesses by term and location',
			},
		],
		default: 'searchBusinesses',
	},
];

const searchProperties: INodeProperties[] = [
	{
		displayName: 'Search Term',
		name: 'searchTerm',
		type: 'string',
		default: '',
		placeholder: 'e.g. coffee',
		description: 'What to search for. Leave empty to return top businesses near the location.',
		displayOptions: { show: { operation: ['searchBusinesses'] } },
	},
	{
		displayName: 'Location',
		name: 'location',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Austin, TX',
		description: 'The location to search within',
		displayOptions: { show: { operation: ['searchBusinesses'] } },
	},
	{
		displayName: 'Category Filter',
		name: 'categoryFilter',
		type: 'string',
		default: '',
		placeholder: 'e.g. restaurants',
		description: 'Yelp category alias to filter by. Optional.',
		displayOptions: { show: { operation: ['searchBusinesses'] } },
	},
	{
		displayName: 'Sort By',
		name: 'searchSortBy',
		type: 'string',
		default: '',
		placeholder: 'e.g. recommended, rating, review_count',
		description: 'How to sort the results. Leave empty for Yelp default.',
		displayOptions: { show: { operation: ['searchBusinesses'] } },
	},
	{
		displayName: 'Maximum Pages',
		name: 'searchMaxPages',
		type: 'number',
		default: 1,
		typeOptions: { minValue: 1 },
		description: 'How many result pages to fetch',
		displayOptions: { show: { operation: ['searchBusinesses'] } },
	},
];

const businessProperties: INodeProperties[] = [
	{
		displayName: 'Place ID',
		name: 'businessPlaceId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. WavvLdfdP6g8aZTtbBQHTw',
		description: 'The Yelp place ID of the business',
		displayOptions: { show: { operation: ['getBusinessDetails'] } },
	},
	{
		displayName: 'Include Full Menu',
		name: 'fullMenu',
		type: 'boolean',
		default: false,
		description: 'Whether to include the full menu in the result',
		displayOptions: { show: { operation: ['getBusinessDetails'] } },
	},
];

const reviewsProperties: INodeProperties[] = [
	{
		displayName: 'Place ID',
		name: 'reviewsPlaceId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. WavvLdfdP6g8aZTtbBQHTw',
		description: 'The Yelp place ID of the business to get reviews for',
		displayOptions: { show: { operation: ['getReviews'] } },
	},
	{
		displayName: 'Sort By',
		name: 'reviewsSortBy',
		type: 'string',
		default: '',
		placeholder: 'e.g. yelp_sort, newest, highest_rated',
		description: 'How to sort the reviews. Leave empty for Yelp default.',
		displayOptions: { show: { operation: ['getReviews'] } },
	},
	{
		displayName: 'Minimum Rating',
		name: 'reviewsRating',
		type: 'string',
		default: '',
		placeholder: 'e.g. 4',
		description: 'Only return reviews with at least this star rating. Optional.',
		displayOptions: { show: { operation: ['getReviews'] } },
	},
	{
		displayName: 'Maximum Pages',
		name: 'reviewsMaxPages',
		type: 'number',
		default: 1,
		typeOptions: { minValue: 1 },
		description: 'How many review pages to fetch',
		displayOptions: { show: { operation: ['getReviews'] } },
	},
];

const outputProperties: INodeProperties[] = [
	{
		displayName: 'Output',
		name: 'output',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'Raw',
				value: 'raw',
				description: 'Return every field the API produces for each result',
			},
			{
				name: 'Simplified',
				value: 'simplified',
				description: 'Return a compact set of the most useful fields',
			},
		],
		default: 'simplified',
		description: 'How much data to return for each result',
	},
];

const authenticationProperties: INodeProperties[] = [
	{
		displayName: 'Authentication',
		name: 'authentication',
		type: 'options',
		options: [
			{
				name: 'API Key',
				value: 'apifyApi',
			},
			{
				name: 'OAuth2',
				value: 'apifyOAuth2Api',
			},
		],
		default: 'apifyApi',
		description: 'Choose which authentication method to use',
	},
];

export const properties: INodeProperties[] = [
	...resourceProperties,
	...searchProperties,
	...businessProperties,
	...reviewsProperties,
	...outputProperties,
	...authenticationProperties,
];
