// Category presentation and formatting only. All inventory is loaded from MongoDB.
export const categories = [
	{
		slug: "exterior",
		name: "Exterior doors",
		shortName: "Exterior",
		image: "/door-exterior.svg",
		description: "Strong first impressions with weather-ready construction.",
	},
	{
		slug: "interior",
		name: "Interior doors",
		shortName: "Interior",
		image: "/dashdoor-interior.webp",
		description: "Clean lines and quiet finishes for every room inside.",
	},
	{
		slug: "glass",
		name: "Glass doors",
		shortName: "Glass",
		image: "/door-glass.svg",
		description: "Bring in the light without giving up privacy or performance.",
	},
	{
		slug: "patio",
		name: "Patio systems",
		shortName: "Patio",
		image: "/dashdoor-patio.webp",
		description: "Wide openings that connect the home to the outside.",
	},
	{
		slug: "barn",
		name: "Barn doors",
		shortName: "Barn",
		image: "/door-barn.svg",
		description: "Warm character, durable hardware, and easy movement.",
	},
	{
		slug: "commercial",
		name: "Commercial doors",
		shortName: "Commercial",
		image: "/door-commercial.svg",
		description: "Built for busy openings, demanding schedules, and daily traffic.",
	},
	{
		slug: "hardware",
		name: "Door hardware",
		shortName: "Hardware",
		image: "/door-hardware.svg",
		description: "The handles, hinges, and details that complete the install.",
	},
];

// Kept for older imports. The storefront catalog is supplied by the server.
export const products = [];

export const categoryBySlug = Object.fromEntries(categories.map((category) => [category.slug, category]));

export const formatCurrency = (value) => `$${Number(value).toFixed(2)}`;
