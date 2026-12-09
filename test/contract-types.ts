// Type-level contract samples: each constant is shaped exactly like what the
// route emits (src/app/api/v1/** in the API repo, 2026-10-03) — numbers where
// the route emits numbers, null where it can null. `npm test` type-checks this
// file (test/tsconfig.json); a type that drifts from the wire shape fails it.
import type {
  CopyTradeSubscription,
  TokenLock,
  AlphaLinkedResponse,
  CandlesResponse,
  CoordinationHistoryResponse,
  DeployerActivityResponse,
  DeployerAlertStats,
  DeployerProfileResponse,
  DeployerStats,
  DeployerTokensResponse,
  KolCompareResponse,
  KolTokenActivity,
  KolWalletProfile,
  KolWalletsResponse,
  ManifestsResponse,
  RecentBond,
  ScoutLeaderboardResponse,
  SignalPerformanceResponse,
  SignalsCatalogResponse,
  SniperDeploy,
  StreamToken,
  TokenBatchResponse,
  TokenListResponse,
  TokenResponse,
  TokenRiskBatchError,
  TokenRiskResponse,
  TokenSearchResponse,
  WalletBatchTradesResponse,
  WalletFlagsResponse,
  WalletFundingResponse,
  WalletListScoreResponse,
  WalletPositionsResponse,
  WalletTrackerTradesResponse,
  AlphaBuyerQualityResponse,
  AlphaCapTableResponse,
  KolTokenTradesResponse,
  TokenBundleResponse,
  TokenBundlesResponse,
  TokenBundleShareResponse,
  TokenBundleClusterEvent,
  TokenBundleExitEvent,
  TokenBundlesFilters,
  PositionWarningType,
  PositionWarningsFilters,
  PositionWarningKolSellSolanaDetail,
  PositionWarningUnlockSolanaDetail,
  PositionWarningUnlockRhcDetail,
  PositionWarningLiquidityRemovedDetail,
  PositionWarningEvent,
  PositionStatusEvent,
  TokenDepthUnsupportedPool,
  TokenHoldersResponse,
  TokenTopTradersResponse,
  DeployerActivityEvent,
} from "../src/index";

// GET /kol/{wallet}?include=pnl_by_token
export const kolWallet = {
  kol: { name: "Ansem", wallet: "W", twitter_url: null, strategy_tag: null, auto_strategy_tag: null },
  stats: { pnl: 1.5, buy_count: 3, sell_count: 1, volume: 4.2, win_rate: 50 },
  scores: {
    winrate_7d: null, winrate_30d: 55, avg_roi_7d: null, avg_roi_30d: null, profit_factor_7d: null, profit_factor_30d: null,
    pnl_7d: null, pnl_30d: null, early_entry_pct_30d: null, consistency_7d: null, median_hold_minutes_30d: null,
    closed_positions_7d: 0, closed_positions_30d: 0, is_heating_up: false, is_cold: false,
  },
  peer_ranks: { percentile_pnl_7d: null, percentile_winrate_7d: 90, percentile_pnl_30d: null, percentile_winrate_30d: null, percentile_early_entry_30d: null },
  recent_trades: [{ token_mint: "M", token_name: null, token_symbol: null, action: "buy", sol_amount: 1, token_amount: 1000, market_cap_usd_at_trade: null, price_usd_at_trade: null, tx_signature: "S", traded_at: "2026-10-01T00:00:00Z" }],
  pnl_by_token: [{ token_mint: "M", token_symbol: "X", token_name: "X", buy_count: 1, sell_count: 0, total_bought: 1, total_sold: 0, pnl: -1, result: "open", first_trade: "t", last_trade: "t" }],
} satisfies KolWalletProfile;

// GET /kol/tokens/{mint} (BASIC adds the delay fields)
export const kolToken = {
  token_mint: "M",
  summary: { kol_count: 1, total_bought_sol: 2, total_sold_sol: 1, net_flow_sol: 1, signal: "accumulating" },
  kols: [{ name: "a", wallet: "W", buy_count: 1, sell_count: 1, total_bought: 2, total_sold: 1, net_sol: -1, position: "net_buyer", first_trade: "t", last_trade: "t" }],
  delay: "5m", delay_seconds: 300,
} satisfies KolTokenActivity;

export const kolWallets = {
  wallets: [{ wallet_address: "W", name: null, twitter_url: null, avatar_url: null, strategy_tag: null, twitter_followers: null, follow_count: 0, is_active: true, tracked_since: null }],
  count: 1, total: 1, limit: 200, offset: 0, has_more: false,
  filters: { active: "true", q: null, strategy: null }, note: "n",
} satisfies KolWalletsResponse;

export const kolCompare = {
  profiles: [{ wallet: "W", found: true }],
  overlap: [],
  overlap_meta: { window_start: "t", min_wallets: 2, total: null, returned: 0, has_more: null, complete: false },
} satisfies KolCompareResponse;

export const scouts = {
  scouts: [{ wallet: "W", name: null, avatar_url: null, twitter_url: null, scout_tier: "S", first_touches_30d: 40, avg_followers_4h: 2.5, swarm_3plus_pct: 50, swarm_5plus_pct: null, computed_at: "t" }],
  count: 1,
} satisfies ScoutLeaderboardResponse;

export const coordHistory = {
  events: [{ token_mint: "M", fired_at: "t", coordination_score: 80, total_fires: 3, kol_buyers: 5, current_mc_usd: null, current_price_usd: null }],
  count: 1,
} satisfies CoordinationHistoryResponse;

// GET /alpha/{wallet}/linked
export const linked = {
  wallet: "W",
  linked: [{ wallet_address: "L", shared_tokens: 4, avg_time_diff_secs: 1.25, avg_sol_diff: 0.000123, similarity_score: 0.81 }],
} satisfies AlphaLinkedResponse;

export const deployerStats = {
  tracked_count: 1, signals_today: 0, bonds_detected: 0, bond_rate: 0,
  tiers: { elite: 1, good: 0, rising: 0 } as DeployerStats["tiers"],
  avg_mc_at_alert_usd_30d: { elite: null, good: 12000, rising: null },
  mc_at_alert_samples_30d: { elite: null, good: 3, rising: 0 },
  mc_at_alert_window_start: "t", mc_at_alert_complete: true,
} satisfies DeployerStats;

export const alertStats = {
  bond_rate: {} as DeployerAlertStats["bond_rate"], multiplier: {} as DeployerAlertStats["multiplier"],
  tiers: {}, period: "all", sampled_rows: 1200, truncated: false,
} satisfies DeployerAlertStats;

export const recentBond: Pick<RecentBond, "instant_bond"> = { instant_bond: true };

// GET /deployer-hunter/{wallet}/tokens
export const deployerTokens = {
  tokens: [{ id: "u", token_mint: "M", token_name: null, token_symbol: null, deployed_at: "t", bonded_at: null, time_to_bond_minutes: null, peak_market_cap: null, mc_at_bond: null, market_cap_at_alert: null, alerted_at: null, instant_bond: false }],
  total: 1, limit: 20, offset: 0, has_more: false,
} satisfies DeployerTokensResponse;
export const notDeployer = { is_deployer: false, wallet: "W", tokens: [], total: 0, limit: 20, offset: 0, has_more: false } satisfies DeployerTokensResponse;

// pump.fun pass-through: typed known keys + unknown extras allowed
export const pumpTokens: DeployerProfileResponse["pump_tokens"] = [
  { mint: "M", image_uri: "u", created_timestamp: 1700000000000, ath_market_cap: 1, usd_market_cap: 1, reply_count: 0, pump_swap_pool: "P", some_new_key: 1 },
];

export const sniper: Pick<SniperDeploy, "attribution_status" | "attribution_checked_at"> = { attribution_status: "corrected", attribution_checked_at: null };

export const earlySniper: Pick<SniperDeploy, "event_id" | "source" | "outer_instruction_index" | "observation_stage" | "execution_status" | "transaction_version" | "transaction_config" | "fee_payer"> = {
  event_id: "solana:S:1:create", source: "shredprism", outer_instruction_index: 1,
  observation_stage: "observed", execution_status: "unknown", transaction_version: 1,
  transaction_config: { config_mask: 1, priority_fee_lamports: "18446744073709551615", compute_unit_limit: null, loaded_accounts_data_size_limit: null, heap_size: null }, fee_payer: null,
};
export const legacyEarly: Pick<SniperDeploy, "transaction_version" | "transaction_config"> = { transaction_version: "legacy", transaction_config: null };
export const earlyDiscovery: Pick<StreamToken, "early_ws_url" | "early_stream"> = {
  early_ws_url: "wss://madeonsol.com/ws/v1/early",
  early_stream: { channels: ["early:deploys"], subscribe_example: { type: "subscribe", channels: ["early:deploys"] }, execution_status: "unknown", note: "Observed intent; execution unknown." },
};

export const streamToken = {
  token: "t", expires_at: null, ws_url: "wss://x", usage: "u",
  subscribe_example: { type: "subscribe", channels: ["kol:trades"] },
  channels: ["kol:trades"],
  rhc_token_prices: { subscribe_example: {}, address_cap: null, coalesce_ms: 250, note: "n" },
  named_subscriptions: { subscribe_example: {}, max_per_connection: 5, note: "n" },
} satisfies StreamToken;

const snapshot = {
  mint: "M", price_usd: null, price_sol: null, market_cap: null, volume_24h_usd: null, volume_24h_sol: null, trades_24h: null, last_trade_at: null,
  deployer: null, kol_activity: { buying_kols: 0, selling_kols: 0, net_flow_sol: 0, signal: "neutral" as const, top_buyers: [] },
  vwap_price_usd: null, vwap_price_sol: null, primary_pool_address: null, price_source: null, price_observed_at: null, price_is_stale: null, price_age_seconds: null,
  deployer_identity: { identity_status: "lookup_failed" as const, history_status: null, address: null, source: null },
  token_supply_burn_detected: null, lp_burn_status: "unknown" as const,
};
export const tokenGet = {
  token: snapshot, as_of: "t", included: ["buyer_quality", "deployer"],
  include_errors: { deployer: { status: 503, error: "deployer lookup temporarily unavailable — retry" } },
} satisfies TokenResponse;
export const tokenBatch = { tokens: [snapshot], count: 1, as_of: "t", degraded_fields: ["kol_activity"] } satisfies TokenBatchResponse;

export const tokenList = {
  tokens: [], pagination: { limit: 50, offset: 0, returned: 0, has_more: false, post_filtered: false }, filters: {},
  deprecations: [{ param: "lp_burned", status: "deprecated", matches: "verified LP evidence only", replacement: "lp_burn_status" }],
} satisfies TokenListResponse;
export const tokenRow: Pick<TokenListResponse["tokens"][number], "lp_burned" | "lp_burn_status" | "token_supply_burn_detected"> = { lp_burned: null, lp_burn_status: "unknown", token_supply_burn_detected: null };

export const tokenSearch = {
  q: "bonk", count: 1,
  results: [{ mint: "M", symbol: "BONK", name: null, match: "symbol_exact", market_cap_usd: 1, liquidity_usd: null, primary_dex: null, last_trade_at: null, image_url: null, twitter: null, website: null }],
} satisfies TokenSearchResponse;

export const riskSingle: Pick<TokenRiskResponse, "dev_status" | "resolved_from"> = { dev_status: "unavailable", resolved_from: { address: "P", kind: "pool", dex: "pumpswap", source: "pool_registry" } };
export const riskBatchErr = { mint: "M", error: "unavailable", code: "risk_inputs_unavailable", unavailable_inputs: ["authorities"], retryable: true } satisfies TokenRiskBatchError;

export const bq: Pick<AlphaBuyerQualityResponse, "signal_stats"> = {
  signal_stats: { dump_cluster_count: { value: 3, bucket: "k>=3", outcome: "dump", hit_rate: 0.6, base_rate: 0.3, lift: 2, sample_n: 120, window_days: 30, as_of: "t", summary: "s" } },
};

export const candlesMeta: Pick<CandlesResponse, "covered_from" | "history_floor" | "history_clamped" | "history_outside_plan" | "truncated"> = {
  covered_from: "t", history_floor: null, history_clamped: false, history_outside_plan: false, truncated: false,
};

export const positionsCache: Pick<WalletPositionsResponse, "cache_age_seconds" | "cache_validation" | "cache_invalidated"> = { cache_age_seconds: 12, cache_validation: "head_checked", cache_invalidated: "new_activity" };

// GET /wallet-tracker/trades — a transfer (action null, no counterparty key)
export const tracker = {
  events: [{ wallet_address: "W", label: null, event_type: "transfer", action: null, token_mint: null, token_symbol: null, token_name: null, sol_amount: 1, token_amount: null, tx_signature: "S", block_time: 1700000000, slot: null, replayed: false, ingested_at: "t", timestamp: "t" }],
  count: 1, ordered_by: "block_time", next_cursor: null, next_cursor_slot: null,
} satisfies WalletTrackerTradesResponse;

export const signals = {
  name: "MadeOnSol Signal Scorecard", description: "d", docs: "https://madeonsol.com/solana-api",
  signals: [{ name: "dump_cluster_count", methodology: "m", performance_endpoint: "https://madeonsol.com/api/v1/signals/dump_cluster_count/performance" }],
} satisfies SignalsCatalogResponse;
export const perfEmpty = { signal: "runner_rate", buckets: [], note: "not computed yet" } satisfies SignalPerformanceResponse;
export const perf = {
  signal: "dump_cluster_count", metric_type: "binary", outcome: "dump", window_days: 30, base_rate: null, test_from: null, test_to: null, as_of: "t", methodology: "m",
  buckets: [{ bucket: "k>=1", hit_rate: 0.5, base_rate: 0.3, lift: 1.6, sample_n: 100 }],
  history: [{ as_of: "t", buckets: [{ bucket: "k>=1", hit_rate: null, lift: null, sample_n: 10 }] }],
} satisfies SignalPerformanceResponse;

export const manifests = {
  manifests: [{ dataset: "token_trades", data_as_of: "t", produced_at: "t", producer: "p", ts_column: "block_time", rows_24h: 10, min_ts: null, max_ts: null, row_count_estimate: 100, schema_hash: "h", fingerprint: "f" }],
  count: 1, dataset: null, methodology_version: "v", note: "n",
} satisfies ManifestsResponse;

export const flags = {
  wallet: "W", as_of: "t", flagged: ["deployer"],
  sources: { deployer: { snapshot_at: "t", active: true, carried: true, tier: "elite" }, alpha: null, dump_cluster: null, kol: null, sniper: null, bundler: null },
  history: [{ source: "deployer", flags: { tier: "elite" }, snapshot_at: "t" }],
  note: "n",
} satisfies WalletFlagsResponse;

export const batchTrades = {
  wallets: [{ wallet: "A", count: 1, trades: [{ tx_signature: "S", token_mint: "M", action: "sell", sol_amount: 1, token_amount: 10, price_sol: 0.1, price_usd: null, market_price_sol: null, market_price_usd: null, block_time: 1700000000, traded_at: "t" }] }],
  since: 1699990000, next_since: 1700000000, limit_per_wallet: 20,
  coverage: { history_start_days: 90, scope: "s", note: "n" },
} satisfies WalletBatchTradesResponse;

export const scoreList = {
  wallets: [
    { address: "A", status: "not_computed", score: null, pnl: null, cache_hit: null, computed_at: null, cache_age_seconds: null, message: "call again" },
  ],
  count: 1, scored: 0, cached: 0, computed_now: 0, no_trades: 0, not_computed: 1, max_wallets: 200, max_live_compute: 25, score_methodology: "m", as_of: "t",
} satisfies WalletListScoreResponse;

// GET /wallet/{address}/funding (wallet-funding.ts getFundingConnections + direct_funding)
const link = { asset: "native", symbol: "SOL", decimals: 9, amount_raw: "1500000000", amount: "1.5", transfer_count: 1, first_seen: "t", last_seen: "t", transactions: [{ tx: "S", explorer_url: "https://solscan.io/tx/S" }] };
export const funding = {
  chain: "solana", chain_id: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp", native_asset: "SOL", address: "W", status: "ok", summary: "s",
  shared_funders: [{
    funder: "F", funder_explorer_url: "u", funder_label: null, service_funder: false,
    to_this_wallet: [link],
    connected_wallets: [{ address: "W2", explorer_url: "u", tracked_as: ["kol"], transfers: [{ ...link, symbol: null, decimals: null, amount: null }] }],
  }],
  pagination: { limit: 10, offset: 0, total: 1, has_more: false },
  coverage: {
    collection_enabled: true, mode: "on", heartbeat_at: "t", collector_current: true, monitoring_started_at: "t",
    last_committed_position: "412345678", last_committed_at: "t",
    tracked_intervals: [{ source: "kol", tracked_since: "t", tracked_until: null }],
    known_gaps: [], supported_transfer_types: ["native"], unsupported_transfer_types: ["spl"], recovery: null, history: "h",
  },
  direct_funding: { observed: false, coverage: "forward_only", coverage_explanation: "e", observation_started_at: null, note: "n" },
  disclaimer: "d",
} satisfies WalletFundingResponse;

// GET /deployer-hunter/{wallet}/activity (2026-10-04): a PRO page (no identity
// block, fee payer only as booleans) and the ULTRA identity block.
const famCov = {
  source: "token_trades (wallet = token deployer)", retention: "r", scope: "s", truncated: false, loaded: true,
  complete: true, complete_from: "2026-09-04T12:00:00.000Z", archive_required_before: null, boundary_known: true,
};
export const deployerActivityPro: DeployerActivityResponse = {
  wallet: "W", is_deployer: true,
  deployer: { tier: "cold", first_deploy_at: "2026-01-01T00:00:00Z", last_deploy_at: "2026-10-04T00:00:00Z" },
  plan: {
    entitlement: "pro", window_days: 30, max_limit: 100,
    history: {
      requested: { from: "2026-09-04T12:00:00.000Z", to: "2026-10-04T12:00:00.000Z", source: "plan_default" },
      effective: { from: "2026-09-04T12:00:00.000Z", to: "2026-10-04T12:00:00.000Z", clamped: false, max_days: 30 },
      online: { from: "2026-09-04T12:00:00.000Z", to: "2026-10-04T12:00:00.000Z", served: true },
      archive_only: null,
    },
  },
  window: { since: "2026-09-04T12:00:00.000Z", until: "2026-10-04T12:00:00.000Z", max_days: 30, applies_to: "event_time" },
  events: [
    { id: "launch:M", type: "launch", at: "2026-10-03T10:00:00Z", time_basis: "ingest", mint: "M", name: "One", symbol: "ONE", launchpad: "pumpfun", bonded_at: null,
      fee_payer_is_creator: false, external_fee_payer: true, dev_buy_sol: 1.5, dev_buy_tokens: 1000, dev_buy_supply_pct: 2.1 },
    { id: "dev_trade:s:M:sell", type: "dev_sell", at: "2026-10-03T11:00:00.000Z", time_basis: "ingest", mint: "M", own_token: true, sol: 2.5, tokens: 5000, price_usd: null, tx: "s" },
    { id: "creator_transferred:t:0", type: "creator_transferred", at: "2026-10-02T12:00:00Z", time_basis: "chain", mint: "M", from: "W", to: "C", direction: "out", initiated_by: "creator", tx: "t" },
    { id: "fee_claim:c:1", type: "fee_claim", at: "2026-10-03T12:00:00Z", time_basis: "chain", kind: "direct", mint: null, amount_raw: "250000000", quote_mint: "So11111111111111111111111111111111111111112", tx: "c" },
    { id: "funding_in:D:native", type: "funding_in", at: "2026-10-01T09:00:00Z", time_basis: "chain_or_ingest", source: "D", asset: "native", amount_raw: "3000000000", transfer_count: 2,
      first_at: "2026-07-06T12:00:00.000Z", last_at: "2026-10-01T09:00:00Z", sample_tx_ids: ["f1"], aggregate: true },
    { id: "capital_out:E:native", type: "capital_out", at: "2026-10-01T13:00:00Z", time_basis: "chain", recipient: "E", asset: "native", amount_raw: "1", decimals: 9, transfer_count: 1,
      first_at: "2026-10-01T13:00:00Z", last_at: "2026-10-01T13:00:00Z", first_tx: "c1", aggregate: true },
  ],
  pagination: { limit: 50, requested_limit: 50, limit_capped: false, next_cursor: null, has_more: false },
  coverage: { status: "observed", families: { dev_trades: famCov, launches: famCov }, future_events_dropped: 0, note: "n" },
};
export const deployerActivityUltraIdentity: DeployerActivityResponse["identity"] = {
  status: "not_available", reason: "identity_stitching_not_released", note: "n",
};
export const deployerActivityNonDeployer: DeployerActivityResponse["coverage"]["families"][string] = { ...famCov, skipped_reason: "no_attributed_launch" };


// GET /copytrade/subscriptions (server 2026-10-04): any-wallet admission + operational state.
export const copytradeAnyWallet = {
  id: 1, name: null, source_wallets: ["W1", "W2"], min_trade_sol: 0, only_action: "buy", sizing_mode: "fixed", sizing_amount: 0.1,
  delivery_mode: "websocket", webhook_url: null, min_mc_usd: null, max_mc_usd: null, is_active: true, created_at: "t", updated_at: "t",
  source_wallets_tracked: ["W1"], source_wallets_untracked: ["W2"],
  operational_state: "eligible", source_admission: "any_wallet",
} satisfies CopyTradeSubscription;
export const copytradeMonitoringDown = {
  ...copytradeAnyWallet, operational_state: "monitoring_unavailable", monitoring_reasons: ["trade_stream_stale"],
} satisfies CopyTradeSubscription;
// Server 2026-12-06: delivery_7d on every rule; null = unknown, not zero.
export const copytradeDelivery7d = {
  ...copytradeAnyWallet,
  delivery_7d: { window_days: 7, signals: 12, delivered: 9, not_delivered_ws_not_connected: 2, not_delivered_ws_not_subscribed: 1,
    not_delivered_other: 0, last_signal_at: "2026-12-06T10:00:00Z", last_delivered_at: null },
} satisfies CopyTradeSubscription;
export const copytradeDelivery7dUnknown = { ...copytradeAnyWallet, delivery_7d: null } satisfies CopyTradeSubscription;
// GET /tokens/{mint}/holders?source=index: excluded is empty and says why.
export const holdersIndexExcluded: Pick<TokenHoldersResponse, "excluded" | "excluded_reason"> = {
  excluded: [], excluded_reason: "index_does_not_publish_excluded_owners",
};

// GET /tokens/{mint}/locks (server 2026-10-03): Sablier holder proof + untracked withdrawals.
export const sablierLockHolder: Pick<TokenLock, "program" | "recipient" | "holder_status" | "last_proven_holder" | "holder_proven_at_slot"> = {
  program: "sablier_lockup", recipient: null, holder_status: "lost_proof", last_proven_holder: "H", holder_proven_at_slot: 312000000,
};
export const smithiiWithdrawals: Pick<TokenLock, "program" | "withdrawn_raw" | "withdrawn" | "withdrawn_tracked" | "claimable_raw" | "claimable"> = {
  program: "smithii_vesting", withdrawn_raw: null, withdrawn: null, withdrawn_tracked: false, claimable_raw: null, claimable: null,
};

// 2026-10-15 terminal gap batch (server main 753b99a0): new routes + opt-in fields.
const heldNow = {
  source: "solana_rpc_getTokenAccountsByOwner", checked_at: "t", wallets: 3, verified_wallets: 2, holding_wallets: 1,
  complete: false, incomplete_reason: "rpc_error", slot_min: 1, slot_max: 2, tokens_held_raw: null, tokens_held: null,
  held_pct_of_supply: null, supply_basis: null,
} as const;
const balanceNow = { amount_raw: "1000", decimals: 6, amount: "0.001", holding: true, token_accounts: 1, slot: 2 };
export const kolTokenTrades = {
  token_mint: "M", trades: [{ id: "u", kol_name: "k", kol_twitter: null, wallet: "W", action: "sell", sol_amount: null, token_amount: 12.5,
    price_usd_at_trade: null, market_cap_usd_at_trade: 1000, tx_signature: null, traded_at: "t" }],
  count: 1, kols_on_page: 1, next_cursor: null, has_more: false, note: "n",
} satisfies KolTokenTradesResponse;
export const tokenBundles = {
  mint: "M", window: "24h", min_wallets: 3, launch_at: "t",
  summary: { cluster_count: 1, launch_clusters: 1, later_clusters: 0, latest_cluster_at: "t", largest_cluster_wallets: 4, baseline: { buys_per_active_unit: 1.2 } },
  clusters: [{ slot: 1, at: "t", minutes_after_launch: 0.5, phase: "launch", wallet_count: 4, new_wallets: 4, atomic_txs: 1, sol_volume: null, token_volume: 10,
    wallets: ["A", "B"], held_now: heldNow, exit: { cluster_id: 9, followed_until: "t", wallets_tracked: 4, wallets_sold: 1, wallets_exited: 0,
      bought_tokens: 10, sold_tokens: 2, sold_pct: 0.2, realized_sol: 0.1, last_sell_at: null } }, { slot: 2, at: "t", minutes_after_launch: null, phase: "unknown",
    wallet_count: 3, new_wallets: 3, atomic_txs: 0, sol_volume: 1, token_volume: null, wallets: [], exit: null }],
  held_now_clusters: 1, exit_tracking: "ok", exit_note: "n", note: "n",
} satisfies TokenBundlesResponse;
export const tokenBundleShare = {
  mint: "M", window: "24h", min_wallets: 3, bundled_pct_of_supply_now: null, scope: "launch_and_clusters", clusters_status: "timeout",
  wallets: { total: 3, launch_cohort_wallets: 2, cluster_wallets: 2, overlap: 1, clusters_counted: 1, verified: 2, holding: 1, max: 60 },
  held_now: heldNow, as_of: "t",
} satisfies TokenBundleShareResponse;
export const bundleHeld: Pick<TokenBundleResponse, "held_now"> & { w: TokenBundleResponse["wallets"][number]["balance_now"] } = { held_now: heldNow, w: null };
export const capTableVerified: Pick<AlphaCapTableResponse, "scout_scores_status" | "scout_scores_note" | "onchain_balance_verification"> & { b: Pick<AlphaCapTableResponse["buyers"][number], "balance_now" | "exited_without_sell" | "holding_status"> } = {
  scout_scores_status: "unavailable", scout_scores_note: "n",
  onchain_balance_verification: { source: "s", checked_at: "t", slot_min: 1, slot_max: 2, verified_wallets: 20, complete: true, verified_still_holding: 5, verified_exited: 15, exited_without_sell: 2, note: "n" },
  b: { balance_now: balanceNow, exited_without_sell: true, holding_status: "verified_zero" },
};
export const buyerQualityHeld: Pick<AlphaBuyerQualityResponse, "dump_cluster_held_now"> = {
  dump_cluster_held_now: { cohort_size: 20, members: 2, held_now: heldNow, wallets: [{ wallet: "W", balance_now: null }], note: "n" },
};
export const holdersFlags: Pick<TokenHoldersResponse, "wallet_flags_meta"> & { f: TokenHoldersResponse["holders"][number]["wallet_flags"] } = {
  wallet_flags_meta: { status: "partial", rule_version: "v1" },
  f: { is_sniper: true, is_bundler: false, is_dumper: false, is_kol: false, is_alpha_tracked: false, is_bot_high_confidence: false, label_coverage: { dumper: { evaluated: false, reason: "r" } } },
};
export const topTradersFifo: Pick<TokenTopTradersResponse, "cost_method" | "cost_method_note"> & { t: Pick<TokenTopTradersResponse["traders"][number], "unmatched_sell_tokens" | "cost_basis_complete" | "unrealized_pnl_sol"> } = {
  cost_method: "fifo", cost_method_note: "n", t: { unmatched_sell_tokens: 0, cost_basis_complete: true, unrealized_pnl_sol: null },
};
export const depthUnsupported = { pool_address: "P", dex: "meteora_dlmm", reason: "dlmm_insufficient_liquidity_in_loaded_bins", fillable_up_to_sol: 0 } as Pick<TokenDepthUnsupportedPool, "reason" | "fillable_up_to_sol">;
export const activityActor: Pick<DeployerActivityEvent, "actor_wallet" | "actor_role" | "token_amount_raw" | "counterparty_class"> = {
  actor_wallet: "W", actor_role: "deployer", token_amount_raw: "18446744073709551615", counterparty_class: null,
};
export const launches24h: DeployerTokensResponse["launches_24h"] = { window_start: "t", window_end: "t", count: null, status: "over_budget", completeness: "indexed_observations_only" };
export const sniperFinalized: SniperDeploy["finalized_at"] = null;
export const bundleClusterEvt = {
  id: 1, chain: "solana", mint: "M", slot: 1, at: "t", minutes_after_launch: 30, phase: "later", launch_at: null, wallet_count: 5, new_wallets: 3,
  atomic_txs: 0, sol_volume: 2, token_volume: null, wallets: ["A"], detected_at: "t",
} satisfies TokenBundleClusterEvent;
export const bundleExitEvt = {
  id: 2, chain: "solana", mint: "M", slot: 1, at: "t", minutes_after_launch: null, phase: "unknown", launch_at: null, wallet_count: 5, new_wallets: 3,
  atomic_txs: 1, detected_at: "t", cluster_id: 1, cluster_detected_at: null, threshold_pct: 50, wallets_tracked: 5, wallets_sold: 3, wallets_exited: 2,
  bought_tokens: 100, sold_tokens: 50, sold_pct: 0.5, realized_sol: 1.2, last_sell_at: "t", recent_sells: [{ wallet: "A", tx_signature: "S", tokens: null, sol: 0.4, at: "t" }],
} satisfies TokenBundleExitEvent;
export const bundlesFilters: TokenBundlesFilters = { mints: ["M"], min_wallets: 3, phases: ["later"], atomic_only: true, bundle_events: ["token:bundle_exit"] };

// 2026-12-06 contract sync (#1747): signal inbox, insider flow, data contracts, unknown-realization counters.
import type {
  SignalInboxResponse as _SignalInboxResponse,
  SignalInboxAckResponse as _SignalInboxAckResponse,
  TokenInsiderFlowResponse as _TokenInsiderFlowResponse,
  DataContract as _DataContract,
  TokenTrade as _TokenTrade,
  TokenBundleShareResponse as _TokenBundleShareResponse,
  KolLeaderboardEntry as _KolLeaderboardEntry,
  AlphaWalletResponse as _AlphaWalletResponse,
  WalletPnlResponse as _WalletPnlResponse,
} from "../src/index.js";
export const inbox: _SignalInboxResponse = {
  products: ["coordination", "rhc_copytrade"], scope: "coordination,rhc_copytrade",
  signals: [{ delivery_id: "coordination:1", signal_id: 1, product: "coordination", fired_at: "t", rule_id: "r", delivery: { pushed: true, push_error: null }, data: {} }],
  next_cursor: null, has_more: false, acked_cursor: null, retention_days: { coordination: 30, rhc_copytrade: 7 }, retained_from: null, start_before_retention: true,
};
export const inboxAck: _SignalInboxAckResponse = { scope: "coordination", advanced: false, acked_now: 0, acked_cursor: null };
const flowNull = { wallets_trading: null, wallets_selling: null, buy_trades: null, sell_trades: null, buy_sol: null, sell_sol: null, sell_tokens: null,
  unpriced_trades: null, amounts: null, net_sell_sol: null, net_sell_usd: null, net_sell_pct_of_buy_volume: null, net_sell_pct_of_liquidity: null,
  null_reasons: { net_sell_sol: "not_captured" } } as const;
export const insider: _TokenInsiderFlowResponse = {
  mint: "M", as_of: "t", rule_version: "insider_flow_v1", time_basis: "ingest_clock",
  windows: { "5m": { from: "t", to: "t", seconds: 300, status: "not_captured", market: { buy_trades: null, sell_trades: null, buy_sol: null, sell_sol: null, unpriced_trades: null },
    insiders: flowNull, by_cohort: { creator: flowNull, kols: flowNull } } },
  cohorts: { creator: { status: "platform_signer", wallet: null }, bundlers: { status: "not_measured", wallets: 0 }, kols: { status: "matched_on_trades" } },
  completeness: { capture: "not_captured" }, liquidity: { liquidity_usd: null, updated_at: null, status: "unknown" }, sol_usd: { price: 150.1, source: "x", status: "ok" },
};
export const dc: _DataContract = { version: "sol-token-trades.v1", assembled_at: "t", source_as_of: null, source_as_of_evidence: "unknown", source_cursor: null,
  ingest_watermark: { source: "signal_recovery_checkpoints", position: 1, position_unit: "slot", position_time: null, writer_state: null }, ingest_watermark_status: "unmeasured" };
export const committedTrade: Pick<_TokenTrade, "committed_at" | "late" | "late_by_ms" | "market_price_observed_at" | "market_price_observed_at_status" | "market_price_source" | "market_price_semantics"> = {
  committed_at: "t", late: null, late_by_ms: null, market_price_observed_at: null, market_price_observed_at_status: "not_recorded", market_price_source: null, market_price_semantics: "last_measured_market_price",
};
export const strict: Pick<_TokenBundleShareResponse, "strict_bundle_pct_of_supply_now" | "clusters_limit" | "wallet_set" | "balance_method" | "strict_bundle"> = {
  strict_bundle_pct_of_supply_now: null, clusters_limit: null, wallet_set: { source: "token_bundle_wallet_set", wallet_cap: 2000, incomplete_reason: null, active_slots: 3 },
  balance_method: "census", strict_bundle: { status: "ok", evidence: null, funding_context: null, tokens_held_raw: "18446744073709551615", held_pct_of_supply: 0.12 },
};
export const lbWinrate: Pick<_KolLeaderboardEntry, "win_rate_status" | "win_rate_window" | "closed_positions_known" | "strategy_tag_source"> = {
  win_rate_status: "not_computed_for_period", win_rate_window: null, closed_positions_known: null, strategy_tag_source: null,
};
export const alphaWallet: _AlphaWalletResponse = {
  summary: {} as _AlphaWalletResponse["summary"],
  tokens: [{ token_mint: "M", rank: 1, first_buy_sol: null, first_buy_sol_status: "unknown_consideration", first_buy_at: null, total_sol_bought: null, total_sol_sold: 0, realized_pnl_sol: null, buy_count: 1, sell_count: 0, result: "unknown" }],
};
export const pnlRecent: Pick<_WalletPnlResponse, "incomplete_reasons" | "covers_full_window" | "truncated_by" | "trades_used" | "trade_cap"> = {
  incomplete_reasons: ["scope_recent", "time_budget"], covers_full_window: false, truncated_by: "time_budget", trades_used: 10000, trade_cap: 10000,
};

// ── position:warnings (WS, PRO+, both chains) ──
export const pwFilters: PositionWarningsFilters = { mints: ["M"], addresses: ["0xabc"] };
export const pwWarning = {
  id: "pw1:token:bundle_exit:1", type: "bundle_exit", chain: "solana", token: "M", severity: "high", observed_at: "t",
  source: { channel: "token:bundles", event: "token:bundle_exit", id: "1" },
  detail: { cluster_id: 7, threshold_pct: 90, sold_fraction: 0.92, wallet_count: 5 },
} satisfies PositionWarningEvent;
export const pwKolSellRhc = {
  id: "pw1:rhc:kol_trade:9", type: "kol_sell", chain: "robinhood", token: "0xabc", severity: "medium", observed_at: null,
  source: { channel: "rhc:kol_trades", event: "rhc:kol_trade", id: "9" },
  detail: { wallet: "0xw", eth_amount: 0.1, tx_hash: "0xh", log_index: 3 },
} satisfies PositionWarningEvent;
// NOT YET EMITTED kinds are typed ahead of activation.
export const pwDevSell: PositionWarningEvent = {
  id: "pw1:dev:activity:2", type: "dev_sell", chain: "solana", token: "M", severity: "medium", observed_at: "t",
  source: { channel: "dev:activity", event: "dev:sell", id: "2" },
  detail: { deployer_wallet: "D", signature: "S", slot: 1, token_amount_raw: "1000", token_decimals: 6, token_amount: 0.001, quote_amount: null, quote_mint: null, venue: null, supply_pct: null },
};
export const pwLiq: PositionWarningLiquidityRemovedDetail = { dex: "pumpswap", pool: "P", provider: null, share_removed: 0.5, share_basis: "reserves", signature: "S", slot: 1 };
export const pwType: PositionWarningType = "unlock_available";
export const pwDetails: [PositionWarningKolSellSolanaDetail, PositionWarningUnlockSolanaDetail, PositionWarningUnlockRhcDetail] = [
  { wallet: "W", kol_name: null, sol_amount: 1, tx_signature: "S" },
  { lock_account: "L", program: "streamflow", unlock_at: "t", amount_raw: "1", locked_amount_raw: null, decimals: 6 },
  { lock_id: "1", family: "pinklock", unlock_at: "t", amount_raw: "1", subject: null },
];
export const pwStatus = {
  version: 1, watching: { mints: 1, addresses: 1 }, cap_per_connection: 25,
  sources: [{ event: "token:bundle_exit", type: "bundle_exit", chain: "solana", source_channel: "token:bundles", delivered: true, last_source_event_at: null, replay: "not_in_v1", durable_history: null }],
  gap_note: "live only",
} satisfies PositionStatusEvent;
