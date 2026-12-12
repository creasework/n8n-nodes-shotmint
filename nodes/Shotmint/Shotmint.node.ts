import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeProperties,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const render = { show: { resource: ['screenshot', 'pdf', 'content'] } };
const fileOut = { show: { resource: ['screenshot', 'pdf'] } };

// Page options shared by every render (names match the API).
const pageOptions: INodeProperties[] = [
	{
		displayName: 'Block Ads',
		name: 'block_ads',
		type: 'boolean',
		default: false,
		description: 'Whether to block ads and trackers before the capture',
	},
	{
		displayName: 'Block Chat Widgets',
		name: 'block_chats',
		type: 'boolean',
		default: false,
		description: 'Whether to hide live-chat bubbles (Intercom, Crisp, Tawk and similar)',
	},
	{
		displayName: 'Cache TTL (Seconds)',
		name: 'cache_ttl',
		type: 'number',
		typeOptions: { minValue: 0 },
		default: 0,
		description: 'Serve the same render again within this many seconds, at no credit',
	},
	{
		displayName: 'Custom CSS',
		name: 'css',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
		description: 'CSS injected into the page before the capture',
	},
	{
		displayName: 'Dark Mode',
		name: 'dark_mode',
		type: 'boolean',
		default: false,
		description: 'Whether to ask the page for its dark colour scheme',
	},
	{
		displayName: 'Delay (Ms)',
		name: 'delay',
		type: 'number',
		typeOptions: { minValue: 0 },
		default: 0,
		description: 'Extra wait after the page loaded, in milliseconds',
	},
	{
		displayName: 'Hide Selectors',
		name: 'hide_selectors',
		type: 'string',
		default: '',
		placeholder: '.cookie-banner, #newsletter',
		description: 'Comma-separated CSS selectors to hide',
	},
	{
		displayName: 'HTML Base URL',
		name: 'base_url',
		type: 'string',
		default: '',
		placeholder: 'https://example.com/',
		description: 'With HTML input: the address relative links and images resolve against',
	},
	{
		displayName: 'User Agent',
		name: 'user_agent',
		type: 'string',
		default: '',
	},
	{
		displayName: 'Viewport Width',
		name: 'width',
		type: 'number',
		typeOptions: { minValue: 100 },
		default: 1280,
	},
	{
		displayName: 'Wait Until',
		name: 'wait_until',
		type: 'options',
		options: [
			{ name: 'DOM Content Loaded', value: 'domcontentloaded' },
			{ name: 'Load', value: 'load' },
			{ name: 'Network Idle', value: 'networkidle' },
		],
		default: 'load',
		description: 'Which browser event ends the page load',
	},
];

const sortByName = (props: INodeProperties[]) =>
	[...props].sort((a, b) => a.displayName.localeCompare(b.displayName));

export class Shotmint implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Shotmint',
		name: 'shotmint',
		icon: { light: 'file:shotmint.svg', dark: 'file:shotmint.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"]}}',
		description: 'Screenshot websites, turn URLs or HTML into PDF, and read pages as Markdown',
		defaults: { name: 'Shotmint' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'shotmintApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Account',
						value: 'account',
						description: 'Credits left on the key, and its top-up link',
					},
					{
						name: 'Page Content',
						value: 'content',
						description: 'Main text of a page as Markdown, plain text or clean HTML',
					},
					{
						name: 'PDF',
						value: 'pdf',
						description: 'Print a URL, several URLs merged, or your HTML to PDF',
					},
					{
						name: 'Screenshot',
						value: 'screenshot',
						description: 'PNG, JPEG or WebP of a URL or your HTML',
					},
					{
						name: 'Site Check',
						value: 'check',
						description:
							'Free (no credit used): uptime, SSL expiry, redirects, headers, broken links, tech, DNS, llms.txt',
					},
				],
				default: 'screenshot',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['screenshot'] } },
				options: [{ name: 'Take', value: 'take', action: 'Take a screenshot' }],
				default: 'take',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['pdf'] } },
				options: [
					{
						name: 'Generate',
						value: 'generate',
						action: 'Generate a PDF',
					},
				],
				default: 'generate',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['content'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get the text of a web page',
					},
				],
				default: 'get',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['check'] } },
				options: [{ name: 'Run', value: 'run', action: 'Run a free site check' }],
				default: 'run',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['account'] } },
				options: [
					{ name: 'Get Credits', value: 'getCredits', action: 'Get the credits left on the key' },
				],
				default: 'getCredits',
			},
			{
				displayName: 'Source',
				name: 'source',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['screenshot', 'content'] } },
				options: [
					{ name: 'URL', value: 'url' },
					{ name: 'HTML', value: 'html' },
				],
				default: 'url',
			},
			{
				displayName: 'Source',
				name: 'source',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['pdf'] } },
				options: [
					{ name: 'URL', value: 'url' },
					{ name: 'Several URLs Merged Into One PDF', value: 'urls' },
					{ name: 'HTML', value: 'html' },
				],
				default: 'url',
			},
			{
				displayName: 'URL',
				name: 'url',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'https://example.com',
				displayOptions: { show: { ...render.show, source: ['url'] } },
			},
			{
				displayName: 'URLs',
				name: 'urls',
				type: 'string',
				typeOptions: { rows: 4 },
				required: true,
				default: '',
				placeholder: 'https://example.com/a\nhttps://example.com/b',
				description: 'One URL per line or comma-separated, printed in this order (1 credit each)',
				displayOptions: { show: { resource: ['pdf'], source: ['urls'] } },
			},
			{
				displayName: 'HTML',
				name: 'html',
				type: 'string',
				typeOptions: { rows: 6 },
				required: true,
				default: '',
				placeholder: '<h1>Invoice {{ $json.number }}</h1>',
				displayOptions: { show: { ...render.show, source: ['html'] } },
			},
			{
				displayName: 'Check',
				name: 'checkType',
				type: 'options',
				options: [
					{ name: 'Broken Links on the Page', value: 'links' },
					{ name: 'DNS and Email (SPF, DMARC, DKIM)', value: 'dns' },
					{ name: 'Llms.txt', value: 'llms' },
					{ name: 'Redirect Chain', value: 'redirects' },
					{ name: 'Security Headers Grade', value: 'headers' },
					{ name: 'SSL Certificate Expiry', value: 'ssl' },
					{ name: 'Technologies Used', value: 'tech' },
					{ name: 'Up or Down', value: 'up' },
				],
				default: 'up',
				displayOptions: { show: { resource: ['check'] } },
			},
			{
				displayName: 'Site',
				name: 'site',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'example.com',
				displayOptions: { show: { resource: ['check'] } },
			},
			{
				displayName: 'Format',
				name: 'format',
				type: 'options',
				options: [
					{ name: 'Clean HTML', value: 'html' },
					{ name: 'Markdown', value: 'markdown' },
					{ name: 'Plain Text', value: 'text' },
				],
				default: 'markdown',
				displayOptions: { show: { resource: ['content'] } },
			},
			{
				displayName: 'Put Output File in Field',
				name: 'binaryPropertyName',
				type: 'string',
				default: 'data',
				required: true,
				description: 'Name of the binary field the image or PDF is written to',
				displayOptions: fileOut,
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: { resource: ['screenshot'] } },
				options: sortByName([
					...pageOptions,
					{
						displayName: 'Device Scale Factor',
						name: 'device_scale_factor',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 3 },
						default: 1,
						description: '2 or 3 for a sharp retina image',
					},
					{
						displayName: 'Element Selector',
						name: 'selector',
						type: 'string',
						default: '',
						placeholder: '#pricing',
						description: 'Capture only this element',
					},
					{ displayName: 'File Name', name: 'filename', type: 'string', default: '' },
					{
						displayName: 'Full Page',
						name: 'full_page',
						type: 'boolean',
						default: false,
						description: 'Whether to capture the whole scrolling page instead of the first screen',
					},
					{
						displayName: 'Image Format',
						name: 'format',
						type: 'options',
						options: [
							{ name: 'JPEG', value: 'jpeg' },
							{ name: 'PNG', value: 'png' },
							{ name: 'WebP', value: 'webp' },
						],
						default: 'png',
					},
					{
						displayName: 'Mobile',
						name: 'mobile',
						type: 'boolean',
						default: false,
						description: 'Whether to emulate a phone (touch, mobile user agent)',
					},
					{
						displayName: 'Quality',
						name: 'quality',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 100 },
						default: 80,
						description: 'JPEG or WebP quality',
					},
					{
						displayName: 'Thumbnail Width',
						name: 'thumb_width',
						type: 'number',
						typeOptions: { minValue: 16 },
						default: 400,
						description: 'Resize the result to this width in pixels',
					},
					{
						displayName: 'Transparent Background',
						name: 'omit_background',
						type: 'boolean',
						default: false,
						description: 'Whether to keep the background transparent (PNG or WebP)',
					},
					{
						displayName: 'Viewport Height',
						name: 'height',
						type: 'number',
						typeOptions: { minValue: 100 },
						default: 800,
					},
				]),
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: { resource: ['pdf'] } },
				options: sortByName([
					...pageOptions,
					{ displayName: 'Author', name: 'author', type: 'string', default: '' },
					{ displayName: 'File Name', name: 'filename', type: 'string', default: '' },
					{
						displayName: 'Footer Template',
						name: 'footer_template',
						type: 'string',
						typeOptions: { rows: 2 },
						default: '',
						description: 'HTML printed at the bottom of each page',
					},
					{
						displayName: 'Header Template',
						name: 'header_template',
						type: 'string',
						typeOptions: { rows: 2 },
						default: '',
						description: 'HTML printed at the top of each page',
					},
					{ displayName: 'Landscape', name: 'landscape', type: 'boolean', default: false },
					{
						displayName: 'Margin',
						name: 'margin',
						type: 'string',
						default: '10mm',
						description: 'One value for all sides (10mm, 0.5in, 0)',
					},
					{
						displayName: 'Outline (Bookmarks)',
						name: 'outline',
						type: 'boolean',
						default: false,
						description: 'Whether to add PDF bookmarks from the headings',
					},
					{
						displayName: 'Page Numbers',
						name: 'page_numbers',
						type: 'boolean',
						default: false,
						description: 'Whether to print "page / total" at the bottom',
					},
					{
						displayName: 'Paper Format',
						name: 'format',
						type: 'options',
						options: [
							{ name: 'A3', value: 'A3' },
							{ name: 'A4', value: 'A4' },
							{ name: 'A5', value: 'A5' },
							{ name: 'Legal', value: 'Legal' },
							{ name: 'Letter', value: 'Letter' },
							{ name: 'Tabloid', value: 'Tabloid' },
						],
						default: 'A4',
					},
					{
						displayName: 'Print Background',
						name: 'print_background',
						type: 'boolean',
						default: true,
						description: 'Whether to print background colours and images',
					},
					{
						displayName: 'Scale',
						name: 'scale',
						type: 'number',
						typeOptions: { minValue: 0.1, maxValue: 2, numberPrecision: 2 },
						default: 1,
					},
					{
						displayName: 'Screen Styles',
						name: 'screen_media',
						type: 'boolean',
						default: false,
						description:
							'Whether to print the page as it looks on screen instead of its print styles',
					},
					{
						displayName: 'Tagged (Accessible) PDF',
						name: 'tagged',
						type: 'boolean',
						default: false,
					},
					{ displayName: 'Title', name: 'title', type: 'string', default: '' },
					{
						displayName: 'Watermark',
						name: 'watermark',
						type: 'string',
						default: '',
						placeholder: 'DRAFT',
					},
				]),
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: { resource: ['content'] } },
				options: sortByName([
					...pageOptions,
					{
						displayName: 'Keep Links',
						name: 'links',
						type: 'boolean',
						default: true,
						description: 'Whether to keep hyperlinks in the Markdown or HTML',
					},
					{
						displayName: 'Main Content Only',
						name: 'main_content',
						type: 'boolean',
						default: true,
						description: 'Whether to drop navigation, footers and sidebars',
					},
					{
						displayName: 'Max Characters',
						name: 'max_chars',
						type: 'number',
						typeOptions: { minValue: 1 },
						default: 1000000,
					},
				]),
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];
		const credentials = await this.getCredentials('shotmintApi');
		const base = String(credentials.baseUrl || 'https://shotmint.creasework.com').replace(
			/\/+$/,
			'',
		);

		for (let i = 0; i < items.length; i++) {
			let failure: NodeApiError | NodeOperationError | undefined;
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const request: IHttpRequestOptions = {
					method: 'GET',
					url: base + '/v1/account',
					headers: { 'User-Agent': 'n8n-nodes-shotmint/0.1.0' },
					returnFullResponse: true,
					ignoreHttpStatusErrors: true,
					json: false,
					encoding: 'arraybuffer',
				};

				if (resource === 'check') {
					request.url = base + '/v1/check';
					request.qs = {
						type: this.getNodeParameter('checkType', i) as string,
						url: this.getNodeParameter('site', i) as string,
					};
				} else if (resource !== 'account') {
					const source = this.getNodeParameter('source', i) as string;
					const body: IDataObject = {
						...(this.getNodeParameter('options', i, {}) as IDataObject),
					};
					if (source === 'urls') {
						body.urls = (this.getNodeParameter('urls', i) as string)
							.split(/[\s,]+/)
							.filter(Boolean);
					} else {
						body[source] = this.getNodeParameter(source, i) as string;
					}
					if (resource === 'content') body.format = this.getNodeParameter('format', i) as string;
					request.method = 'POST';
					request.url = base + '/v1/' + resource;
					request.body = JSON.stringify(body);
					request.headers = { ...request.headers, 'Content-Type': 'application/json' };
				}

				const res = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'shotmintApi',
					request,
				)) as { statusCode: number; headers: IDataObject; body: Buffer };
				const buf = Buffer.from(res.body);
				const type = String(res.headers['content-type'] || '');
				const parsed = (): IDataObject => {
					try {
						return JSON.parse(buf.toString('utf8')) as IDataObject;
					} catch {
						return { error: buf.toString('utf8').slice(0, 500) };
					}
				};

				if (res.statusCode >= 400) {
					const err = parsed();
					// Out of credits: the API names the one-tap top-up link (key filled in) and the free refill date.
					failure = new NodeApiError(this.getNode(), err as JsonObject, {
						httpCode: String(res.statusCode),
						message: String(err.error || err.message || 'Shotmint answered HTTP ' + res.statusCode),
						description: String(err.agent_message || err.hint || err.topup_url || ''),
						itemIndex: i,
					});
				} else {
					const meta: IDataObject = {};
					if (res.headers['x-credits-remaining'] !== undefined)
						meta.credits_remaining = Number(res.headers['x-credits-remaining']);
					if (res.headers['x-page-status'] !== undefined)
						meta.page_status = Number(res.headers['x-page-status']);

					if (
						resource === 'account' ||
						resource === 'check' ||
						resource === 'content' ||
						type.includes('json')
					) {
						out.push({ json: { ...parsed(), ...meta }, pairedItem: { item: i } });
					} else {
						const property = this.getNodeParameter('binaryPropertyName', i) as string;
						const disposition = String(res.headers['content-disposition'] || '');
						const fileName =
							/filename="([^"]+)"/.exec(disposition)?.[1] ||
							(resource === 'pdf' ? 'page.pdf' : 'screenshot.' + (type.split('/')[1] || 'png'));
						const binary = await this.helpers.prepareBinaryData(buf, fileName, type.split(';')[0]);
						out.push({
							json: { ...meta, file_name: fileName, mime_type: binary.mimeType, size: buf.length },
							binary: { [property]: binary },
							pairedItem: { item: i },
						});
					}
				}
			} catch (error) {
				failure = new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
			if (failure) {
				if (!this.continueOnFail()) throw failure;
				out.push({
					json: { error: failure.message, description: failure.description },
					pairedItem: { item: i },
				});
			}
		}
		return [out];
	}
}
