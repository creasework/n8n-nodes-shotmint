import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ShotmintApi implements ICredentialType {
	name = 'shotmintApi';

	displayName = 'Shotmint API';

	icon: Icon = {
		light: 'file:../nodes/Shotmint/shotmint.svg',
		dark: 'file:../nodes/Shotmint/shotmint.dark.svg',
	};

	documentationUrl = 'https://shotmint.creasework.com/docs';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Free key with 25 renders a month at https://shotmint.creasework.com (no signup). Paid credits never expire.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://shotmint.creasework.com',
			description: 'Leave as is unless Shotmint support gives you another address',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-API-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/v1/account',
			method: 'GET',
		},
	};
}
