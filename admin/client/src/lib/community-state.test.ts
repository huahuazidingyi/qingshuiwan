import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CommunityProvider,
  type CommunityContextValue,
  createInitialCommunityState,
  isValidCommunityState,
  useCommunity,
} from "@/contexts/CommunityContext";
import { rewards, services, topics } from "./community-data";

describe("community demo seed state", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps Lin Xiao’s fictional opening ledger balanced at 360", () => {
    const state = createInitialCommunityState();
    const earned = state.transactions
      .filter(transaction => transaction.type === "earn")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const spent = state.transactions
      .filter(transaction => transaction.type === "spend")
      .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);

    expect(state.balance).toBe(360);
    expect(state.totalEarned).toBe(580);
    expect(state.totalSpent).toBe(220);
    expect(earned).toBe(state.totalEarned);
    expect(spent).toBe(state.totalSpent);
    expect(state.balance).toBe(earned - spent);
    expect(state.serviceRecords).toEqual([
      expect.objectContaining({ serviceId: "elder", status: "completed" }),
    ]);
    expect(
      state.serviceRecords.some(record => record.serviceId === "river")
    ).toBe(false);
    expect(state.orders.map(order => order.code)).toEqual([
      "DEMO1001",
      "DEMO1002",
      "DEMO1003",
    ]);
    expect(state.orders.every(order => order.date < "2026-10-21")).toBe(true);
    expect(isValidCommunityState(state)).toBe(true);
  });

  it("exports the prescribed raw catalog and rejects a broken ledger", () => {
    expect(services.map(service => service.id)).toEqual([
      "river",
      "elder",
      "library",
      "garden",
    ]);
    expect(rewards.map(reward => reward.id)).toEqual([
      "coffee",
      "craft",
      "haircut",
      "vegetable",
      "reading",
      "health",
    ]);
    expect(topics.map(topic => topic.id)).toEqual(["park", "festival"]);
    expect(topics.find(topic => topic.id === "park")?.multiple).toBe(false);
    expect(topics.find(topic => topic.id === "festival")?.multiple).toBe(true);
    expect(
      services.find(service => service.id === "river")?.image
    ).toBeTruthy();
    expect(rewards.find(reward => reward.id === "coffee")?.image).toBeTruthy();
    expect(rewards.find(reward => reward.id === "craft")?.image).toBeTruthy();

    const broken = createInitialCommunityState();
    broken.transactions[0].amount = 119;
    expect(isValidCommunityState(broken)).toBe(false);
  });

  it("persists guarded service, redemption, and vote actions without duplicate awards", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    });

    let api: CommunityContextValue | null = null;
    function Probe() {
      api = useCommunity();
      return null;
    }
    renderToStaticMarkup(
      createElement(CommunityProvider, null, createElement(Probe))
    );
    if (!api) throw new Error("Community provider did not expose its API.");

    expect(api.enroll("river").ok).toBe(true);
    expect(api.enroll("river").ok).toBe(false);
    expect(api.completeService("river").ok).toBe(true);
    expect(api.completeService("river").ok).toBe(false);
    expect(api.redeem("reading").ok).toBe(true);
    expect(api.castVote("park", ["shade", "play"]).ok).toBe(false);
    expect(api.castVote("park", ["shade"]).ok).toBe(true);
    expect(api.castVote("park", ["shade"]).ok).toBe(false);
    expect(api.castVote("festival", ["market", "music", "swap"]).ok).toBe(
      false
    );
    expect(api.castVote("festival", ["market", "music"]).ok).toBe(true);

    const raw = storage.get("qswpoints.community.demo.v2");
    expect(raw).toBeTruthy();
    const persisted = JSON.parse(raw!) as unknown;
    expect(isValidCommunityState(persisted)).toBe(true);
    if (!isValidCommunityState(persisted))
      throw new Error("Persisted demo state is invalid.");
    expect(persisted).toMatchObject({
      balance: 400,
      totalEarned: 660,
      totalSpent: 260,
    });
    expect(persisted.orders.at(-1)).toMatchObject({
      rewardId: "reading",
      code: "DEMO1004",
    });
  });
});
