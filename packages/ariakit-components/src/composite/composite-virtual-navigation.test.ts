import { describe, expect, test } from "vitest";
import {
  createCompositeStore,
  getCompositeNavigationItems,
} from "./composite-store.ts";
import type { CompositeStoreItem } from "./composite-store.ts";

const TOTAL = 800;
const WINDOW = 30;

function createCityStore() {
  const allItems: CompositeStoreItem[] = Array.from(
    { length: TOTAL },
    (_, index) => ({
      id: `city-${index}`,
      value: `City ${index}`,
    }),
  ) as CompositeStoreItem[];
  const store = createCompositeStore({ defaultItems: allItems });
  // A virtualized list only publishes the mounted window in renderedItems;
  // `items` keeps the complete logical set.
  const mountedWindow = allItems.slice(0, WINDOW).map((item) => ({ ...item }));
  store.setState("renderedItems", mountedWindow);
  return { store, allItems, mountedWindow };
}

describe("getCompositeNavigationItems", () => {
  test("uses the full logical set when renderedItems is only a mounted window", () => {
    const { store, allItems } = createCityStore();
    expect(getCompositeNavigationItems(store.getState())).toBe(allItems);
  });

  test("uses the DOM-sorted rendered view when every item is mounted", () => {
    const items: CompositeStoreItem[] = [
      { id: "a", element: {} as HTMLElement },
      { id: "b", element: {} as HTMLElement },
      { id: "c", element: {} as HTMLElement },
    ];
    const store = createCompositeStore({ defaultItems: items });
    const reordered = [
      { ...items[2], element: items[2].element },
      { ...items[1], element: items[1].element },
      { ...items[0], element: items[0].element },
    ];
    store.setState("renderedItems", reordered);
    expect(getCompositeNavigationItems(store.getState())).toBe(reordered);
  });
});

describe("virtualized composite navigation overrides", () => {
  test("store.first/last keep the renderedItems default contract", () => {
    const { store } = createCityStore();
    expect(store.first()).toBe("city-0");
    expect(store.last()).toBe(`city-${WINDOW - 1}`);
  });

  test("callers can navigate the full logical set through explicit options", () => {
    const { store, allItems } = createCityStore();
    const navigationItems = getCompositeNavigationItems(store.getState());
    expect(store.first({ renderedItems: navigationItems })).toBe("city-0");
    expect(store.last({ renderedItems: navigationItems })).toBe(
      `city-${TOTAL - 1}`,
    );
    expect(
      store.next({ activeId: `city-${WINDOW - 1}`, renderedItems: allItems }),
    ).toBe("city-30");
    expect(store.down({ activeId: "city-400", renderedItems: allItems })).toBe(
      "city-401",
    );
    expect(store.up({ activeId: "city-400", renderedItems: allItems })).toBe(
      "city-399",
    );
    expect(
      store.next({ activeId: "city-799", renderedItems: allItems }),
    ).toBeUndefined();
  });
});
