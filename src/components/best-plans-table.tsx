// An API's best plans as a table, from an answer you have, like a routeLoader$'s. It calls nothing.
import { component$ } from '@builder.io/qwik';
import { formatPerThousand } from '../format';
import type { DatacircleBest } from '../types';
import { DatacircleCredit } from './datacircle-credit';

export interface BestPlansTableProps {
	/** The answer of `best()` or `useDatacircleBest`. */
	best: DatacircleBest;
	/** The table's caption: "Best <API> plans" when left out, none when null. */
	caption?: string | null;
	/** A class of yours, beside `datacircle-best`. */
	class?: string;
}

export const BestPlansTable = component$<BestPlansTableProps>((props) => (
	<figure class={props.class ? `datacircle-best ${props.class}` : 'datacircle-best'}>
		<table>
			{props.caption !== null && <caption>{props.caption ?? `Best ${props.best.api} plans`}</caption>}
			<thead>
				<tr>
					<th scope="col">Rank</th>
					<th scope="col">Provider</th>
					<th scope="col">Plan</th>
					<th scope="col">Score /100</th>
					<th scope="col">$ per 1,000</th>
				</tr>
			</thead>
			<tbody>
				{props.best.plans.map((plan, i) => (
					<tr key={`${i}-${plan.page}`}>
						<td>{plan.rank ?? '–'}</td>
						<td>{plan.provider}</td>
						<td>{plan.page ? <a href={plan.page}>{plan.plan}</a> : plan.plan}</td>
						<td>{plan.score ?? '–'}</td>
						<td>{formatPerThousand(plan.perThousand)}</td>
					</tr>
				))}
			</tbody>
		</table>
		<figcaption>
			<DatacircleCredit href={props.best.bestPage} />
		</figcaption>
	</figure>
));
