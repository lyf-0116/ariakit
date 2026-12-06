---
"@ariakit/components": patch
"@ariakit/react-components": patch
---

Unify the navigation item set for virtualized composite and combobox lists

A virtualized city selector can hold hundreds of logical options while only
mounting a window of roughly thirty DOM nodes. The keyboard layer previously
consulted three different item sets: the registered/controlled `items`, the
mounted `renderedItems`, and whether the active item had a real element.
Home/End and the item key handler only traversed the mounted window, the
container arrow handler switched to the full set when the active item had no
element, and typeahead chose whichever of the two arrays was larger. The
result was End stopping at the window edge (and staying there on a second
press), typed matches on unmounted options whose highlight and
`aria-activedescendant` did not match focus or Enter, and every mounted option
becoming a tab stop when the active target was not mounted.

The interaction layer now resolves one navigation list with
`getCompositeNavigationItems`: the full logical `items` collection when
`renderedItems` is only a mounted window, otherwise the DOM-sorted
`renderedItems` (which preserves order after keyed reordering). The container
and item key handlers pass that list explicitly, so Home/End, arrows and
typeahead traverse the same options on every event path. The roving tabindex
logic keeps mounted window items out of the tab order when the active logical
item is not mounted, while retaining the existing Tab recovery when the
active id has been removed from the collection (#3232, #4129).
