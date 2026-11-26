// Only the collection and product documents opt in. All other destinations use ordinary navigation.
export function ProductTransition() {
  return (
    <style>{`@media (prefers-reduced-motion: no-preference) {
    @view-transition { navigation: auto; }
    ::view-transition-group(*) {animation-duration:480ms;animation-timing-function:cubic-bezier(.23,.7,.25,1);}
    ::view-transition-group(root) {animation-duration:330ms;}
    ::view-transition {pointer-events:none;}
  }`}</style>
  );
}
