import questionsData from '$lib/questions.json';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const domain = questionsData.domains.find(d => d.slug === params.domain);

	if (!domain) {
		throw error(404, 'Domain not found');
	}

	return {
		domain
	};
};
