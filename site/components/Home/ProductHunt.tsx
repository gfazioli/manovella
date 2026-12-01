/** The Product Hunt launch's post id: the badge shows at the end of the hero's strip once it is set */
const PRODUCT_HUNT_POST_ID = '';

/** Product Hunt's badge, the directory's own image (its verifier looks for it), or nothing. */
export function ProductHunt() {
  if (!PRODUCT_HUNT_POST_ID) {
    return null;
  }
  return (
    <a
      className="ph"
      href="https://www.producthunt.com/@gfazioli"
      target="_blank"
      rel="noopener noreferrer"
    >
      <img
        src={`https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=${encodeURIComponent(PRODUCT_HUNT_POST_ID)}&theme=dark`}
        alt="Manovella on Product Hunt"
        width={250}
        height={54}
      />
    </a>
  );
}
