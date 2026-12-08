// Only storefront browsing documents opt in. All other destinations use ordinary navigation.
export function ProductTransition() {
  return (
    <style>{`@media (prefers-reduced-motion: no-preference) {
    @view-transition { navigation: auto; }
    ::view-transition-group(*) {animation-duration:390ms;animation-timing-function:cubic-bezier(.23,.7,.25,1);}
    ::view-transition-group(root) {animation-duration:320ms;}
    ::view-transition {pointer-events:none;}
  }`}</style>
  );
}
