import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";
import type { Group } from "@/lib/group-types";

const groups: Group[] = [
  {
    id: "pupp-test",
    kind: "pupp",
    first_date: "2027-01-04",
    last_date: "2027-05-01",
    starts: "18:00",
    ends: "19:00",
    price: 14,
    open: true,
    remaining: 2,
    confirmed: 3,
  },
  {
    id: "vbe11-test",
    kind: "vbe11",
    first_date: "2027-01-05",
    last_date: "2027-05-02",
    starts: "18:00",
    ends: "19:00",
    price: 14,
    open: true,
    remaining: 0,
    confirmed: 5,
  },
];

let fetchMock: ReturnType<typeof vi.fn>;
let scrollToMock: ReturnType<typeof vi.fn>;

function groupCard(grade: string) {
  const card = screen.getByText(grade, { exact: true }).closest("article");
  if (!card) throw new Error(`Group card not found: ${grade}`);
  return card;
}

async function renderRegistration() {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ["/registracija"] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  await waitFor(() =>
    expect(
      within(groupCard("10 klasė")).getByRole("button", { name: "Registruotis" }),
    ).toBeEnabled(),
  );
  scrollToMock.mockClear();
}

function expectNoRegistrationSubmission() {
  expect(fetchMock).not.toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ method: "POST" }),
  );
}

beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ groups, registrationOpen: true }),
  });
  scrollToMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("scrollTo", scrollToMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Group registration form navigation", () => {
  it("scrolls after mounting, repeats for the same group, and preserves switched group metadata", async () => {
    await renderRegistration();
    const puppButton = within(groupCard("10 klasė")).getByRole("button", { name: "Registruotis" });

    fireEvent.click(puppButton);
    const registrationHeading = await screen.findByRole("heading", {
      name: "Registracija į grupę",
    });
    await waitFor(() => expect(scrollToMock).toHaveBeenCalledTimes(1));
    expect(scrollToMock).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: "smooth" }));
    expect(registrationHeading).toHaveFocus();

    fireEvent.click(puppButton);
    await waitFor(() => expect(scrollToMock).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("heading", { name: "Registracija į grupę" })).toBeInTheDocument();

    const waitlistButton = within(groupCard("11 klasė")).getByRole("button", {
      name: "Į laukiančiųjų sąrašą",
    });
    fireEvent.click(waitlistButton);
    const waitlistHeading = await screen.findByRole("heading", { name: "Laukiančiųjų sąrašas" });
    await waitFor(() => expect(scrollToMock).toHaveBeenCalledTimes(3));
    const form = waitlistHeading.closest("form");
    expect(form).not.toBeNull();
    expect(within(form as HTMLFormElement).getByText(/11 klasė/)).toBeInTheDocument();
    expect(waitlistHeading).toHaveFocus();
    expectNoRegistrationSubmission();
  });

  it("uses non-animated scrolling when reduced motion is preferred", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(() => ({ matches: true }) as MediaQueryList);
    await renderRegistration();
    const puppButton = within(groupCard("10 klasė")).getByRole("button", { name: "Registruotis" });

    fireEvent.click(puppButton);
    await screen.findByRole("heading", { name: "Registracija į grupę" });
    await waitFor(() => expect(scrollToMock).toHaveBeenCalledTimes(1));
    expect(scrollToMock).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: "auto" }));
    expectNoRegistrationSubmission();
  });
});
