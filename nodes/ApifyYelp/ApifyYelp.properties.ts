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
			location: context.getNodeParameter('location', itemIndex, '') as string,
			sort_by: context.getNodeParameter('searchSortBy', itemIndex),
			max_pages: context.getNodeParameter('searchMaxPages', itemIndex),
		};
		const category = context.getNodeParameter('categoryFilter', itemIndex, '') as string;
		if (category) input.category_filter = category;
		// A pasted search URL carries the term, location, category, sort and
		// filters. Values in the URL win over the fields above.
		const searchUrl = context.getNodeParameter('searchUrl', itemIndex, '') as string;
		if (searchUrl) input.search_url = searchUrl;
		const searchDomain = context.getNodeParameter('searchYelpDomain', itemIndex, '') as string;
		if (searchDomain) input.yelp_domain = searchDomain;
		return input;
	}

	if (opKey === 'business') {
		const input: Record<string, any> = {
			place_ids: [context.getNodeParameter('businessPlaceId', itemIndex)],
			full_menu: context.getNodeParameter('fullMenu', itemIndex),
		};
		const businessDomain = context.getNodeParameter('businessYelpDomain', itemIndex, '') as string;
		if (businessDomain) input.yelp_domain = businessDomain;
		return input;
	}

	// reviews
	const input: Record<string, any> = {
		place_id: context.getNodeParameter('reviewsPlaceId', itemIndex),
		sort_by: context.getNodeParameter('reviewsSortBy', itemIndex),
		max_pages: context.getNodeParameter('reviewsMaxPages', itemIndex),
	};
	const rating = context.getNodeParameter('reviewsRating', itemIndex, '') as string;
	if (rating) input.rating = rating;
	const reviewsDomain = context.getNodeParameter('reviewsYelpDomain', itemIndex, '') as string;
	if (reviewsDomain) input.yelp_domain = reviewsDomain;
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
				action: 'Get business details by URL or place ID',
				description: 'Get full details for a business from its Yelp URL, place ID or alias',
			},
			{
				name: 'Get Reviews',
				value: 'getReviews',
				action: 'Get reviews for a business',
				description: 'Get reviews for a business from its Yelp URL, place ID or alias',
			},
			{
				name: 'Search Businesses',
				value: 'searchBusinesses',
				action: 'Search businesses by location or search URL',
				description: 'Search Yelp businesses by term and location, or from a pasted Yelp search URL',
			},
		],
		default: 'searchBusinesses',
	},
];

const searchProperties: INodeProperties[] = [
	{
		displayName: 'Yelp Search URL',
		name: 'searchUrl',
		type: 'string',
		default: '',
		placeholder: 'e.g. https://www.yelp.com/search?find_desc=coffee&find_loc=New+York%2C+NY',
		description:
			'Paste a Yelp search results URL from your browser. The search term, location, category, sort order and filters are read out of it, and values in the URL take precedence over the fields below. Supply this or Location. The page offset in the URL is ignored, use Maximum Pages instead.',
		displayOptions: { show: { operation: ['searchBusinesses'] } },
	},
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
		default: '',
		placeholder: 'e.g. Austin, TX',
		description: 'The location to search within. Required unless you paste a Yelp Search URL above.',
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
	{
		displayName: 'Yelp Domain',
		name: 'searchYelpDomain',
		type: 'string',
		default: '',
		placeholder: 'e.g. www.yelp.co.uk',
		description:
			'Regional Yelp domain to search. Leave empty for the US site. A short form like yelp.co.uk is expanded for you, and a pasted regional search URL sets this automatically.',
		displayOptions: { show: { operation: ['searchBusinesses'] } },
	},
];

const businessProperties: INodeProperties[] = [
	{
		displayName: 'Business (URL, Place ID, or Alias)',
		name: 'businessPlaceId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. https://www.yelp.com/biz/maman-new-york-22',
		description:
			'The business to look up: a Yelp business page URL pasted from your browser, the encoded place ID (e.g. DE0ROwygh-86i4s-WLp8wQ), or the alias (e.g. maman-new-york-22). A URL is converted locally, so it costs no extra.',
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
	{
		displayName: 'Yelp Domain',
		name: 'businessYelpDomain',
		type: 'string',
		default: '',
		placeholder: 'e.g. www.yelp.co.uk',
		description:
			'Regional Yelp domain the business is on. Only needed for a bare alias or ID from a non-US site; a pasted regional URL sets this automatically.',
		displayOptions: { show: { operation: ['getBusinessDetails'] } },
	},
];

const reviewsProperties: INodeProperties[] = [
	{
		displayName: 'Business (URL, Place ID, or Alias)',
		name: 'reviewsPlaceId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. https://www.yelp.com/biz/maman-new-york-22',
		description:
			'The business to get reviews for: a Yelp business page URL pasted from your browser, the encoded place ID (e.g. ED7A7vDdg8yLNKJTSVHHmg), or the alias (e.g. maman-new-york-22). A URL or alias is resolved for you, which adds one place_resolved event to the run; an encoded place ID skips that fee.',
		displayOptions: { show: { operation: ['getReviews'] } },
	},
	{
		displayName: 'Sort By',
		name: 'reviewsSortBy',
		type: 'string',
		default: '',
		placeholder: 'e.g. date_desc, rating_desc, elites_desc',
		description:
			'How to sort the reviews: relevance_desc, date_desc, date_asc, rating_desc, rating_asc or elites_desc. Leave empty for Yelp default.',
		displayOptions: { show: { operation: ['getReviews'] } },
	},
	{
		displayName: 'Rating Filter',
		name: 'reviewsRating',
		type: 'string',
		default: '',
		placeholder: 'e.g. 5 or 4,5',
		description:
			'Keep only reviews with these star ratings. A single value or a comma-separated list. Optional.',
		displayOptions: { show: { operation: ['getReviews'] } },
	},
	{
		displayName: 'Maximum Pages',
		name: 'reviewsMaxPages',
		type: 'number',
		default: 1,
		typeOptions: { minValue: 1 },
		description: 'How many review pages to fetch, up to 49 reviews each',
		displayOptions: { show: { operation: ['getReviews'] } },
	},
	{
		displayName: 'Yelp Domain',
		name: 'reviewsYelpDomain',
		type: 'string',
		default: '',
		placeholder: 'e.g. www.yelp.co.uk',
		description:
			'Regional Yelp domain the business is on. Only needed for a bare alias or ID from a non-US site; a pasted regional URL sets this automatically.',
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
