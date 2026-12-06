import { useStoreState } from "@ariakit/react-store";
import { click, press, q, sleep } from "@ariakit/test";
import { render } from "@ariakit/test/react";
import { useEffect } from "react";
import { afterEach, describe, expect, test } from "vitest";
import { ComboboxItem } from "../combobox/combobox-item.tsx";
import { ComboboxList } from "../combobox/combobox-list.tsx";
import { ComboboxPopover } from "../combobox/combobox-popover.tsx";
import { useComboboxStore } from "../combobox/combobox-store.ts";
import { Combobox } from "../combobox/combobox.tsx";
import { CompositeItem } from "./composite-item.tsx";
import { useCompositeStore } from "./composite-store.ts";
import type { CompositeStoreItem } from "./composite-store.ts";
import { CompositeTypeahead } from "./composite-typeahead.tsx";
import { Composite } from "./composite.tsx";

const TOTAL = 800;
const WINDOW = 30;

interface CityData extends CompositeStoreItem {
  value: string;
  label: string;
}

const CITIES: CityData[] = Array.from({ length: TOTAL }, (_, index) => ({
  id: `city-${index}`,
  value: `city${String(index).padStart(4, "0")}`,
  label: `City ${index}`,
}));

interface StoreRef<T> {
  current: T | null;
}

function windowForActive(activeId: string | null | undefined) {
  const index = CITIES.findIndex((city) => city.id === activeId);
  if (index < 0) return 0;
  return Math.max(0, Math.min(index - 14, TOTAL - WINDOW));
}

function CityComposite({
  followActive,
  storeRef,
}: {
  followActive: boolean;
  storeRef: StoreRef<ReturnType<typeof useCompositeStore<CityData>>>;
}) {
  const store = useCompositeStore<CityData>({
    defaultItems: CITIES,
    focusLoop: false,
    focusWrap: false,
    virtualFocus: false,
  });
  useEffect(() => {
    storeRef.current = store;
  }, [store, storeRef]);
  const activeId = useStoreState(store, "activeId");
  const start = followActive ? windowForActive(activeId) : 0;
  const visible = CITIES.slice(start, start + WINDOW);

  return (
    <div>
      <button type="button" data-testid="before-control">
        Before
      </button>
      <Composite
        store={store}
        aria-label="City list"
        data-testid="city-composite"
      >
        <CompositeTypeahead store={store}>
          {visible.map((city, offset) => (
            <CompositeItem
              key={city.id}
              id={city.id}
              store={store}
              role="option"
              typeaheadText={city.value}
              data-city-index={start + offset}
            >
              {city.label}
            </CompositeItem>
          ))}
        </CompositeTypeahead>
      </Composite>
      <button type="button" data-testid="after-control">
        After
      </button>
    </div>
  );
}

function CityCombobox({
  storeRef,
}: {
  storeRef: StoreRef<ReturnType<typeof useComboboxStore>>;
}) {
  const store = useComboboxStore({
    defaultItems: CITIES,
    focusLoop: false,
    focusWrap: false,
  });
  useEffect(() => {
    storeRef.current = store;
  }, [store, storeRef]);
  const activeId = useStoreState(store, "activeId");
  const selectedValue = useStoreState(store, "selectedValue");
  const start = windowForActive(activeId);
  const visible = CITIES.slice(start, start + WINDOW);

  return (
    <div>
      <Combobox store={store} aria-label="City combobox" autoSelect={false} />
      <ComboboxPopover store={store} unmountOnHide>
        <ComboboxList store={store} aria-label="City options">
          {visible.map((city, offset) => (
            <ComboboxItem
              key={city.id}
              id={city.id}
              store={store}
              value={city.label}
              data-city-index={start + offset}
            >
              {city.label}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxPopover>
      <output data-testid="selected-city">{String(selectedValue ?? "")}</output>
    </div>
  );
}

let unmount: (() => void) | undefined;
afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("virtualized city composite keyboard", () => {
  test("End/Home traverse the full 800-item set and stay at the boundary", async () => {
    const storeRef: StoreRef<ReturnType<typeof useCompositeStore<CityData>>> = {
      current: null,
    };
    const rendered = await render(
      <CityComposite followActive storeRef={storeRef} />,
    );
    unmount = rendered.unmount;
    const store = storeRef.current!;

    await click(q.option("City 0"));
    expect(q.option("City 0")).toHaveFocus();

    await press.End();
    await sleep(20);
    expect(store.getState().activeId).toBe("city-799");
    expect(q.option("City 799")).toHaveAttribute("data-active-item");
    expect(q.option("City 799")).toHaveFocus();

    await press.End();
    await sleep(20);
    expect(store.getState().activeId).toBe("city-799");

    await press.Home();
    await sleep(20);
    expect(store.getState().activeId).toBe("city-0");
    expect(q.option("City 0")).toHaveAttribute("data-active-item");
  });

  test("arrow keys cross the mounted window boundary on the full set", async () => {
    const storeRef: StoreRef<ReturnType<typeof useCompositeStore<CityData>>> = {
      current: null,
    };
    const rendered = await render(
      <CityComposite followActive storeRef={storeRef} />,
    );
    unmount = rendered.unmount;
    const store = storeRef.current!;

    await click(q.option("City 0"));
    for (let index = 0; index < 31; index += 1) {
      await press.ArrowDown();
    }
    await sleep(20);
    expect(store.getState().activeId).toBe("city-31");
    expect(q.option("City 31")).toHaveAttribute("data-active-item");

    for (let index = 0; index < 10; index += 1) {
      await press.ArrowUp();
    }
    await sleep(20);
    expect(store.getState().activeId).toBe("city-21");
  });

  test("typeahead resolves an unmounted match from the full logical set", async () => {
    const storeRef: StoreRef<ReturnType<typeof useCompositeStore<CityData>>> = {
      current: null,
    };
    const rendered = await render(
      <CityComposite followActive storeRef={storeRef} />,
    );
    unmount = rendered.unmount;
    const store = storeRef.current!;

    await click(q.option("City 0"));
    for (const char of "city0799") {
      await press(char);
    }
    await sleep(20);
    expect(store.getState().activeId).toBe("city-799");
    expect(q.option("City 799")).toHaveAttribute("data-active-item");
  });

  test("an active target outside the window never makes all options tab stops", async () => {
    const storeRef: StoreRef<ReturnType<typeof useCompositeStore<CityData>>> = {
      current: null,
    };
    const rendered = await render(
      <CityComposite followActive={false} storeRef={storeRef} />,
    );
    unmount = rendered.unmount;
    const store = storeRef.current!;

    expect(q.option.all()).toHaveLength(WINDOW);
    store.setActiveId("city-400");
    await sleep(20);

    const options = q.option.all();
    expect(options).toHaveLength(WINDOW);
    for (const option of options) {
      expect(option.getAttribute("tabindex")).toBe("-1");
    }
    expect(
      document.querySelectorAll('[role="option"][tabindex="0"]'),
    ).toHaveLength(0);
  });
});

describe("virtualized city combobox", () => {
  test("arrow movement and Enter commit the same active city via activedescendant", async () => {
    const storeRef: StoreRef<ReturnType<typeof useComboboxStore>> = {
      current: null,
    };
    const rendered = await render(<CityCombobox storeRef={storeRef} />);
    unmount = rendered.unmount;
    const store = storeRef.current!;

    await click(q.combobox("City combobox"));
    expect(q.listbox()).toBeVisible();

    for (let index = 0; index < 40; index += 1) {
      await press.ArrowDown();
    }
    // With no initial active id, the first ArrowDown lands on the first item
    // (city-0); the remaining presses walk the full set one by one.
    await press.ArrowDown();
    await sleep(30);

    expect(store.getState().activeId).toBe("city-40");
    const input = q.combobox("City combobox");
    expect(input.getAttribute("aria-activedescendant")).toBe("city-40");
    expect(q.option("City 40")).toHaveAttribute("data-active-item");

    await press.Enter();
    await sleep(30);
    expect(store.getState().selectedValue).toBe("City 40");
    expect(
      document.querySelector("[data-testid='selected-city']")?.textContent,
    ).toBe("City 40");
  });
});
