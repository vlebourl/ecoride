import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { useSwipeNavigation } from "../useSwipeNavigation";

function Shell({ locked }: { locked: boolean }) {
  const swipe = useSwipeNavigation();
  const { pathname } = useLocation();
  return (
    <div
      onTouchStart={swipe.onTouchStart}
      onTouchMove={swipe.onTouchMove}
      onTouchEnd={swipe.onTouchEnd}
    >
      <span data-testid="path">{pathname}</span>
      <nav data-testid="nav">nav</nav>
      <div
        data-testid="page"
        data-no-swipe={locked ? "" : undefined}
        data-ride-lock={locked ? "" : undefined}
      >
        <span data-testid="target">page</span>
      </div>
    </div>
  );
}

function swipeLeft(el: Element) {
  fireEvent.touchStart(el, { touches: [{ clientX: 300, clientY: 200 }] });
  fireEvent.touchMove(el, { touches: [{ clientX: 200, clientY: 205 }] });
  fireEvent.touchEnd(el, { changedTouches: [{ clientX: 150, clientY: 205 }] });
}

const renderAt = (locked: boolean) =>
  render(
    <MemoryRouter initialEntries={["/trip"]}>
      <Shell locked={locked} />
    </MemoryRouter>,
  );

describe("useSwipeNavigation", () => {
  it("changes tab on a horizontal swipe", () => {
    renderAt(false);
    swipeLeft(screen.getByTestId("target"));
    expect(screen.getByTestId("path").textContent).toBe("/stats");
  });

  // Critique F38: the trip page sets data-no-swipe during a ride.
  it("ignores a swipe that starts inside [data-no-swipe]", () => {
    renderAt(true);
    swipeLeft(screen.getByTestId("target"));
    expect(screen.getByTestId("path").textContent).toBe("/trip");
  });

  // A swipe that starts on the bottom nav, outside the trip page, must not
  // leave the ride either.
  it("ignores a swipe anywhere while a ride locks the screen", () => {
    renderAt(true);
    swipeLeft(screen.getByTestId("nav"));
    expect(screen.getByTestId("path").textContent).toBe("/trip");
  });
});
