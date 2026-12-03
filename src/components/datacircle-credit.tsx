// A link to https://datacircle.dev that says "Data from Datacircle": the credit the API's data asks for (CC BY 4.0).
import { component$ } from '@builder.io/qwik';
import { HOME } from '../constants';

export interface DatacircleCreditProps {
	/** The page the link opens, like an answer's `bestPage`: https://datacircle.dev when left out or null. */
	href?: string | null;
	/** The link's words: "Data from Datacircle" when left out. */
	text?: string;
	/** A class of yours, beside `datacircle-credit`. */
	class?: string;
}

export const DatacircleCredit = component$<DatacircleCreditProps>((props) => (
	<a href={props.href || HOME} class={props.class ? `datacircle-credit ${props.class}` : 'datacircle-credit'}>
		{props.text || 'Data from Datacircle'}
	</a>
));
