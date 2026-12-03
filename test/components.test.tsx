// The components and hooks rendered by Qwik's server render on a stand-in of the API, as a Qwik City page's first HTML holds
// them. Clicks and the calls a browser makes again are tested in a Qwik City app in headless Chromium (scripts/browse.mjs).
import { component$, Resource } from '@builder.io/qwik';
import { renderToString } from '@builder.io/qwik/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
	BestPlans,
	BestPlansTable,
	DatacircleClient,
	DatacircleCredit,
	forgetDatacircleAnswers,
	useDatacircleApis,
	useDatacircleBest,
	useDatacirclePlans,
	useDatacircleProvider
} from '../src';
import type { DatacircleBest } from '../src';
import { standIn } from './standin';
import type { StandIn } from './standin';

let api: StandIn;
let best: DatacircleBest;

beforeAll(async () => {
	api = await standIn();
	best = await new DatacircleClient({ baseUrl: api.base }).best('email-finder', { limit: 3 });
});
afterAll(() => api.close());
beforeEach(() => {
	api.seen.length = 0;
	forgetDatacircleAnswers();
});

const paths = () => api.seen.map((s) => s.path);
/** An element's text, its tags and Qwik's comments left out. */
const text = (html: string) => html.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '').trim();
const render = async (node: any) => (await renderToString(node, { containerTagName: 'div' })).html;
/** Each credit's link, class and words. */
const credits = (html: string) =>
	[...html.matchAll(/<a href="([^"]*)" class="(datacircle-credit[^"]*)"[^>]*>(.*?)<\/a>/g)].map((m) => [m[1], m[2], text(m[3])]);

describe('BestPlansTable and DatacircleCredit', () => {
	it('show the plans of an answer, each linking its page, with the credit, and call nothing', async () => {
		const html = await render(<BestPlansTable best={best} />);
		expect(text(html.match(/<caption[^>]*>(.*?)<\/caption>/)![1])).toBe('Best Employee email plans');
		const rows = [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)]
			.slice(1)
			.map((row) => [...row[1].matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((cell) => text(cell[1])));
		expect(rows.map((r) => r[0])).toEqual(['1', '2', '3']);
		expect(rows.map((r) => r[1])).toEqual(best.plans.map((p) => p.provider));
		expect(rows.map((r) => r[2])).toEqual(best.plans.map((p) => p.plan));
		expect(rows.every((r) => /^\$/.test(r[4]))).toBe(true);
		for (const plan of best.plans) expect(html).toContain(`<a href="${plan.page}"`);
		expect(credits(html)).toEqual([['https://datacircle.dev/best-email-finder-api', 'datacircle-credit', 'Data from Datacircle']]);
		expect(api.seen).toHaveLength(0);
	});

	it('take a caption, none, and a class of yours', async () => {
		const mine = await render(<BestPlansTable best={best} caption="Email finders" class="mine" />);
		expect(mine).toMatch(/<figure class="datacircle-best mine"/);
		expect(text(mine.match(/<caption[^>]*>(.*?)<\/caption>/)![1])).toBe('Email finders');
		expect(await render(<BestPlansTable best={best} caption={null} />)).not.toContain('<caption');
		expect(credits(await render(<DatacircleCredit />))).toEqual([['https://datacircle.dev', 'datacircle-credit', 'Data from Datacircle']]);
		expect(credits(await render(<DatacircleCredit href={null} text="Prices from Datacircle" class="small" />))).toEqual([
			['https://datacircle.dev', 'datacircle-credit small', 'Prices from Datacircle']
		]);
	});
});

describe('BestPlans', () => {
	it("is in a server render's HTML, its call made once and shared", async () => {
		const Page = component$(() => (
			<div>
				<BestPlans api="email-finder" limit={3} baseUrl={api.base} />
				<BestPlans api="email-finder" limit={3} baseUrl={api.base} caption="Again" />
			</div>
		));
		const html = await render(<Page />);
		expect(html).toContain('Best Employee email plans');
		expect(html).toContain('>Again<');
		expect(html).toContain(`href="${best.plans[0].page}"`);
		expect(html).toContain('href="https://datacircle.dev/best-email-finder-api" class="datacircle-credit"');
		expect(html).not.toContain('Loading');
		expect(paths()).toEqual(['/apis/email-finder/best?limit=3']);
	});

	it("shows the API's words on a refusal", async () => {
		const html = await render(<BestPlans api="nope" baseUrl={api.base} />);
		expect(html).toMatch(/<p class="datacircle-error"[^>]*>no API has the slug nope<\/p>/);
	});
});

describe('the hooks', () => {
	it('make the four calls, in a server render too', async () => {
		const Page = component$(() => {
			const apis = useDatacircleApis({ baseUrl: api.base });
			const first = useDatacircleBest('email-finder', { limit: 3 }, { baseUrl: api.base });
			const plans = useDatacirclePlans({ api: 'email-finder', sort: 'price', limit: 2 }, { baseUrl: api.base });
			const provider = useDatacircleProvider('bright-data', { plans: 'best' }, { baseUrl: api.base });
			return (
				<ul>
					<Resource value={apis} onResolved={(a) => <li id="apis">{a.length} APIs</li>} />
					<Resource value={first} onResolved={(b) => <li id="first">First: {b?.plans[0].provider}</li>} />
					<Resource value={plans} onResolved={(p) => <li id="plans">{p.plans.length} plans</li>} />
					<Resource value={provider} onResolved={(p) => <li id="provider">{p?.provider}</li>} />
				</ul>
			);
		});
		const { html } = await renderToString(<Page />, { containerTagName: 'div' });
		const items = [...html.matchAll(/<li id="(\w+)"[^>]*>(.*?)<\/li>/g)].map((m) => [m[1], text(m[2])]);
		expect(items).toEqual([
			['apis', '4 APIs'],
			['first', `First: ${best.plans[0].provider}`],
			['plans', '2 plans'],
			['provider', 'Bright Data']
		]);
		expect(paths().sort()).toEqual([
			'/apis',
			'/apis/email-finder/best?limit=3',
			'/plans?api=email-finder&sort=price&limit=2',
			'/providers/bright-data?plans=best'
		]);
	});

});

describe('the hooks with no slug', () => {
	it('give null and make no call', async () => {
		const Page = component$(() => {
			const best = useDatacircleBest('  ', undefined, { baseUrl: api.base });
			const provider = useDatacircleProvider('', undefined, { baseUrl: api.base });
			return (
				<p>
					<Resource value={best} onResolved={(b) => <span id="best">{b === null ? 'none' : 'some'}</span>} />
					<Resource value={provider} onResolved={(p) => <span id="provider">{p === null ? 'none' : 'some'}</span>} />
				</p>
			);
		});
		const html = await render(<Page />);
		expect(text(html.match(/<p[^>]*>(.*?)<\/p>/)![1])).toBe('nonenone');
		expect(api.seen).toHaveLength(0);
	});
});
