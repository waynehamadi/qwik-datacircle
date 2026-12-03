// Qwik hooks for the four calls of Datacircle's open API. Each gives a resource for Qwik's <Resource>: a server render waits
// for its answer and puts it in the page, and the browser calls again only when a signal the hook reads changes.
import { isSignal, useResource$ } from '@builder.io/qwik';
import type { ReadonlySignal, ResourceReturn, Signal } from '@builder.io/qwik';
import { shared } from './cache';
import { DatacircleClient } from './client';
import type { DatacircleClientOptions } from './client';
import type {
	DatacircleApi,
	DatacircleBest,
	DatacircleBestParams,
	DatacirclePlans,
	DatacirclePlansParams,
	DatacircleProvider,
	DatacircleProviderParams
} from './types';

/** A value, or a signal of it: the hook calls again when the signal changes. */
export type DatacircleValue<T> = T | Signal<T> | ReadonlySignal<T>;

/** The client the hooks call: the API's address and a timeout. */
export type DatacircleHookOptions = Omit<DatacircleClientOptions, 'fetch'>;

/** The value now, read by the resource's track: a signal's or a store's keys followed. */
function read<T>(value: DatacircleValue<T>): T {
	const now = isSignal(value) ? (value.value as T) : value;
	return now && typeof now === 'object' ? ({ ...now } as T) : now;
}

function slugOf(slug: string | null | undefined): string {
	return String(slug ?? '').trim();
}

/** Every API on Datacircle's sheet, with its slug, its counts and its best plan. `GET /apis` */
export const useDatacircleApis = (options?: DatacircleHookOptions): ResourceReturn<DatacircleApi[]> =>
	useResource$<DatacircleApi[]>(() => {
		const client = new DatacircleClient(options);
		return shared(client.apisUrl(), () => client.apis());
	});

/**
 * An API's plans, best first, each with its rank. `GET /apis/{slug}/best`. Null for an empty slug, with no call.
 * @param slug The API's slug, like "email-finder", or a signal of it.
 */
export const useDatacircleBest = (
	slug: DatacircleValue<string | null | undefined>,
	params?: DatacircleValue<DatacircleBestParams | undefined>,
	options?: DatacircleHookOptions
): ResourceReturn<DatacircleBest | null> =>
	useResource$<DatacircleBest | null>(async ({ track }) => {
		const [api, asked] = track(() => [slugOf(read(slug)), read(params)] as const);
		if (!api) return null;
		const client = new DatacircleClient(options);
		return shared(client.bestUrl(api, asked), () => client.best(api, asked));
	});

/** Every plan, or an API's, or those whose provider or plan name holds every word of `query`. `GET /plans` */
export const useDatacirclePlans = (
	params?: DatacircleValue<DatacirclePlansParams | undefined>,
	options?: DatacircleHookOptions
): ResourceReturn<DatacirclePlans> =>
	useResource$<DatacirclePlans>(async ({ track }) => {
		const asked = track(() => read(params));
		const client = new DatacircleClient(options);
		return shared(client.plansUrl(asked), () => client.plans(asked));
	});

/**
 * One provider on every API it sells: its rank on each and its plans there. `GET /providers/{slug}`. Null for an empty slug.
 * @param slug The provider's slug, like "bright-data", or a signal of it.
 */
export const useDatacircleProvider = (
	slug: DatacircleValue<string | null | undefined>,
	params?: DatacircleValue<DatacircleProviderParams | undefined>,
	options?: DatacircleHookOptions
): ResourceReturn<DatacircleProvider | null> =>
	useResource$<DatacircleProvider | null>(async ({ track }) => {
		const [provider, asked] = track(() => [slugOf(read(slug)), read(params)] as const);
		if (!provider) return null;
		const client = new DatacircleClient(options);
		return shared(client.providerUrl(provider, asked), () => client.provider(provider, asked));
	});
