// ─────────────────────────────────────────────────────────────────────────────
// MadeOnSol SDK
// Official TypeScript wrapper for the MadeOnSol Solana API.
// Zero dependencies — uses native fetch (Node ≥ 18).
// ─────────────────────────────────────────────────────────────────────────────

import { MadeOnSolStream } from "./stream.js";
import type { StreamClientOptions } from "./stream.js";

export { MadeOnSolStream, STREAM_CHANNELS } from "./stream.js";
export type {
  StreamClientOptions,
  StreamChannel,
  StreamEventName,
  StreamEvent,
  StreamLifecycleEvent,
  StreamWarning,
  StreamCursor,
  StreamReplayResult,
  StreamGap,
  StreamFatal,
  StreamSubscription,
  StreamSubscribeOptions,
} from "./stream.js";

const BASE_URL = "https://madeonsol.com/api/v1";

// ─── Error ───────────────────────────────────────────────────────────────────

export class MadeOnSolError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "MadeOnSolError";
    this.status = status;
    this.body = body;
  }
}

// ─── Shared types ────────────────────────────────────────────────────────────

export interface PaginationParams {
  limit?: number;
  offset?: number;
}

/** Free (BASIC) tier 5-minute delay metadata — present only on delayed feed responses. */
export interface FreeTierDelayMeta {
  /** e.g. "5m" */
  delay?: string;
  delay_seconds?: number;
  /** The delayed cutoff the page was served at. */
  as_of?: string;
  delay_note?: string;
  /** Pricing URL. */
  upgrade?: string;
}

/** Present when a filter was applied after the candidate fetch. `scan_truncated: true` means more matches MAY exist past `next_cursor`. */
export interface FeedScanInfo {
  post_filtered: boolean;
  scanned: number;
  scan_truncated: boolean;
  scan_budget: number;
}

// ─── KOL types ───────────────────────────────────────────────────────────────

export type KolAction = "buy" | "sell";
export type LeaderboardPeriod = "today" | "7d" | "30d" | "90d" | "180d";
export type CoordinationPeriod = "1h" | "6h" | "24h" | "7d";
export type KolStrategy = "scalper" | "day_trader" | "swing_trader" | "hodler" | "mixed";
export type KolLeaderboardSort =
  | "pnl"
  | "winrate"
  | "volume"
  | "avg_roi"
  | "profit_factor"
  | "early_entry_pct"
  | "consistency";
export type KolWalletInclude = "pnl_by_token" | "recent_winners" | "recent_losers";

export interface KolFeedParams {
  /** Number of trades to return (1–100). Default: 50. */
  limit?: number;
  /** LEGACY cursor — return trades strictly older than this ISO 8601 timestamp (skips same-timestamp rows). Prefer `cursor`. */
  before?: string;
  /** PREFERRED pagination: `next_cursor` from the previous page — opaque strict (traded_at, id) keyset. Cannot be combined with `before`. */
  cursor?: string;
  /** Poll cursor — only trades strictly newer than this ISO time (feed back `next_since`). */
  since?: string;
  /** "token" embeds the /token/{mint} snapshot on each row (≤20 distinct mints per page). */
  include?: "token";
  /** Filter by trade direction. */
  action?: KolAction;
  /** Filter by a specific KOL wallet address. */
  kol?: string;
  /** Minimum SOL amount per trade. */
  min_sol?: number;
  /** Maximum token age in minutes at trade time. */
  token_age_max_min?: number;
  /** Return only buys — convenience alias for action="buy". */
  exclude_sells?: boolean;
  /** Only trades by KOLs with 7d win rate >= this (0–100). */
  min_kol_winrate?: number;
  /** Filter by auto-classified strategy tag. */
  strategy?: KolStrategy;
  /** v1.6 — Lower bound on market_cap_usd_at_trade. Trades with unknown MC are dropped when this is set. */
  min_mc_usd?: number;
  /** v1.6 — Upper bound on market_cap_usd_at_trade. */
  max_mc_usd?: number;
}

export interface KolLeaderboardParams {
  /** Time window for ranking. Default: "7d". */
  period?: LeaderboardPeriod;
  /** Sort key. Default: "pnl". */
  sort?: KolLeaderboardSort;
  /** Filter by auto-classified strategy tag. */
  strategy?: KolStrategy;
  /** Minimum 7d win rate (0–100). */
  min_winrate?: number;
  /** Max results (1–100). Default: 50. */
  limit?: number;
}

export interface KolWalletParams {
  /** Comma-separated extras: "pnl_by_token", "recent_winners", "recent_losers". PRO/ULTRA only. */
  include?: KolWalletInclude | string;
}

export interface KolCoordinationParams {
  /** Look-back window. Default: "24h". */
  period?: CoordinationPeriod;
  /** Minimum number of KOLs required to flag coordination (2–50). Default: 3. */
  min_kols?: number;
  /** Max results (1–50). Default: 20. */
  limit?: number;
  /** Minimum average 7d win rate across cluster KOLs (0–100). */
  min_avg_winrate?: number;
  /** Require at least 2 distinct strategy tags in the cluster (filters echo chambers). */
  unique_strategies?: boolean;
  /** v1.1 — Include major memecoins (WIF/BONK/POPCAT). Default: false. */
  include_majors?: boolean;
  /** v1.1 — Peak-density sliding window in minutes (1–60). Default: 15. */
  window_minutes?: number;
  /** v1.1 — Minimum composite coordination score (0–100). Default: 0. */
  min_score?: number;
  /** v1.6 — Lower bound on the cluster's entry MC (MC at the chronologically-first KOL buy). Tokens with unknown entry MC are dropped when this is set. */
  min_mc_usd?: number;
  /** v1.6 — Upper bound on the cluster's entry MC. */
  max_mc_usd?: number;
}

export interface KolTradeDeployer {
  wallet: string;
  tier: string;
  bonding_rate?: number | null;
}

export interface KolTrade {
  tx_signature: string;
  wallet_address: string;
  kol_name?: string | null;
  kol_twitter?: string | null;
  action: KolAction;
  token_mint: string;
  token_name?: string | null;
  token_symbol?: string | null;
  token_image_url?: string | null;
  sol_amount: number;
  token_amount: number;
  /** Token market cap in USD at the moment of trade (real-time, sourced from
   *  our in-memory price tracker — not the Dexscreener spot which lags). */
  market_cap_usd_at_trade?: number | null;
  /** Token price in USD at the moment of trade. */
  price_usd_at_trade?: number | null;
  traded_at: string;
  kol_strategy_tag?: string | null;
  kol_auto_strategy_tag?: string | null;
  kol_winrate_7d?: number | null;
  kol_winrate_30d?: number | null;
  kol_early_entry_pct_30d?: number | null;
  kol_is_heating_up?: boolean | null;
  kol_percentile_pnl_7d?: number | null;
  kol_percentile_winrate_7d?: number | null;
  token_age_minutes?: number | null;
  deployer?: KolTradeDeployer | null;
  deployer_tier?: string | null;
  /** include=token only — the /token/{mint} snapshot (null past the 20-mint cap). */
  token?: TokenResponseBody | null;
}

export interface KolFeedResponse extends FreeTierDelayMeta {
  trades: KolTrade[];
  count: number;
  data_age_seconds?: number | null;
  /** LEGACY strict timestamp cursor (skips same-timestamp siblings) — pass as `before`. Prefer `next_cursor`. */
  next_before?: string | null;
  /** Pass as `cursor` for the next (older) page; null at the end. */
  next_cursor?: string | null;
  /** false only when the candidate feed is exhausted — never inferred from a short filtered page. */
  has_more?: boolean;
  /** Present when a filter was applied after the candidate fetch. */
  scan?: FeedScanInfo;
  /** Poll cursor — pass as `since` to fetch only newer rows. */
  next_since?: string | null;
  /** Echo of the `since` parameter. */
  since?: string | null;
  /** WebSocket channel (`kol:trades`) that pushes the same rows. */
  stream?: TokenFeedStreamPointer;
  /** Present only when include= was honoured. */
  included?: Array<"token">;
  /** Present only when include=token hit the 20-distinct-mint cap. */
  include_truncated?: { token: string[]; note: string };
  /** Present only when an unknown include= value was sent. */
  include_errors?: Record<string, { status: number; error: string }>;
  _rid?: string;
  data_contract?: DataContract;
}

export interface KolLeaderboardEntry {
  name?: string | null;
  wallet: string;
  strategy_tag?: string | null;
  auto_strategy_tag?: string | null;
  pnl: number;
  buy_count: number;
  sell_count: number;
  volume: number;
  win_rate?: number | null;
  avg_roi?: number | null;
  profit_factor?: number | null;
  early_entry_pct_30d?: number | null;
  consistency_7d?: number | null;
  is_heating_up?: boolean | null;
  is_cold?: boolean | null;
  percentile_pnl_7d?: number | null;
  percentile_winrate_7d?: number | null;
  percentile_pnl_30d?: number | null;
  percentile_winrate_30d?: number | null;
  /** Median position hold duration in minutes over the last 30 days. */
  median_hold_minutes_30d?: number | null;
  /** Percentile rank for early entry (0–100) over the last 30 days. */
  percentile_early_entry_30d?: number | null;
  /** Number of buys with a known entry MC in the period; null when that read failed (`entry_mc_complete: false`). */
  entry_mc_samples?: number | null;
  /** Average entry market cap (USD) over the period; null when unknown. */
  avg_entry_mc_usd?: number | null;
  strategy_tag_source?: "classifier_076" | "fifo_auto_v2" | "in_window_auto_512" | null;
  auto_strategy_tag_source?: "fifo_auto_v2" | "in_window_auto_512";
  /** `fifo_full_history` = win_rate is the full-history FIFO win rate. Absent = the in-window leaderboard win rate. */
  win_rate_method?: "fifo_full_history" | "unavailable";
  /** `not_computed_for_period` = the FIFO win rate exists for 7d and 30d only (win_rate null for other periods). */
  win_rate_status?: KolWinrateStatus | "not_computed_for_period";
  win_rate_window?: "7d" | "30d" | null;
  win_rate_rule_version?: string | null;
  win_rate_computed_at?: string | null;
  /** Win-rate denominator for win_rate_window. */
  closed_positions_known?: number | null;
  /** Closed positions with an unproven realization in win_rate_window (not in the denominator). */
  unknown_realizations_winrate?: number | null;
  /** (KOL, token) positions with a sell of unknown proceeds, excluded from realized PnL / win rate / ROI. */
  unknown_realizations?: number;
  unknown_proceeds_sells?: number;
  incomplete_reasons?: Array<"proceeds_unattributed" | (string & {})>;
}

export interface KolLeaderboardPagination {
  limit: number;
  offset: number;
  returned: number;
  /** Entries in the filtered universe. */
  total: number;
  has_more: boolean;
}

/** The fixed ranked set pagination walks (top KOLs by realized PnL for the period). */
export interface KolLeaderboardUniverse {
  kind: string;
  period: string;
  max_size: number;
  size: number;
  note: string;
}

export interface KolLeaderboardResponse {
  leaderboard: KolLeaderboardEntry[];
  pagination?: KolLeaderboardPagination;
  universe?: KolLeaderboardUniverse;
  /** Start of the entry-MC aggregation window (ISO). */
  entry_mc_window_start?: string | null;
  /** false when the entry-MC read failed (entry MC fields are then null). */
  entry_mc_complete?: boolean;
  period: string;
  sort?: string | null;
  /** Echo — present only when the filter was sent. */
  strategy?: string;
  /** Echo — present only when the filter was sent. */
  min_winrate?: number;
  _rid?: string;
}

/** One row of `pnl_by_token` on `GET /kol/{wallet}` (only with `include: "pnl_by_token"`). SOL figures. */
export interface KolPnlByToken {
  token_mint: string;
  token_symbol: string | null;
  token_name: string | null;
  buy_count: number;
  sell_count: number;
  /** SOL spent buying this token. */
  total_bought: number;
  /** SOL received selling this token. */
  total_sold: number;
  /** total_sold − total_bought, SOL. */
  pnl: number;
  result: "open" | "win" | "loss";
  first_trade: string;
  last_trade: string;
  /** @deprecated Never sent by the API — use `token_mint`. */
  mint?: string;
  /** @deprecated Never sent by the API — use `pnl` (SOL). */
  realized_pnl_usd?: number;
  /** Sells with unknown proceeds on this token. */
  unknown_proceeds_sells?: number;
}

/** `recent_winners` / `recent_losers` row on `GET /kol/{wallet}`. */
export interface KolWalletClosedToken {
  token_mint: string;
  token_symbol: string | null;
  token_name: string | null;
  pnl: number;
  roi_pct: number | null;
  buy_count: number;
  sell_count: number;
  first_trade: string;
  last_trade: string;
}

/** `GET /kol/{wallet}` — what `client.kol.wallet()` returns. */
export interface KolWalletProfile {
  kol: { name: string; wallet: string; twitter_url: string | null; strategy_tag: string | null; auto_strategy_tag: string | null };
  /** Sums over the returned trades only (not full history). `win_rate` (0–100) only when per-token PnL was computed. */
  stats: { pnl: number; buy_count: number; sell_count: number; volume: number; win_rate?: number };
  scores: {
    winrate_7d: number | null;
    winrate_30d: number | null;
    avg_roi_7d: number | null;
    avg_roi_30d: number | null;
    profit_factor_7d: number | null;
    profit_factor_30d: number | null;
    pnl_7d: number | null;
    pnl_30d: number | null;
    early_entry_pct_30d: number | null;
    consistency_7d: number | null;
    median_hold_minutes_30d: number | null;
    closed_positions_7d: number;
    closed_positions_30d: number;
    is_heating_up: boolean;
    is_cold: boolean;
  };
  /** Percentile vs the other tracked KOLs; null when not ranked. */
  peer_ranks: {
    percentile_pnl_7d: number | null;
    percentile_winrate_7d: number | null;
    percentile_pnl_30d: number | null;
    percentile_winrate_30d: number | null;
    percentile_early_entry_30d: number | null;
  };
  /** Up to 100 most recent trades. */
  recent_trades: {
    token_mint: string;
    token_name: string | null;
    token_symbol: string | null;
    action: KolAction;
    sol_amount: number;
    token_amount: number;
    market_cap_usd_at_trade: number | null;
    price_usd_at_trade: number | null;
    tx_signature: string;
    traded_at: string;
  }[];
  pnl_by_token?: KolPnlByToken[];
  recent_winners?: KolWalletClosedToken[];
  recent_losers?: KolWalletClosedToken[];
  _rid?: string;
  /** @deprecated Never sent by the API — use `kol.wallet`. */
  wallet?: string;
  /** @deprecated Never sent by the API — use `kol.name`. */
  kol_name?: string | null;
  /** @deprecated Never sent by the API — use `kol.twitter_url`. */
  kol_twitter?: string | null;
  /** @deprecated Never sent by the API — use `stats.pnl` (SOL). */
  total_pnl_usd?: number;
  /** @deprecated Never sent by the API — use `stats.win_rate`. */
  win_rate?: number;
  /** @deprecated Never sent by the API — use `stats.buy_count + stats.sell_count`. */
  trade_count?: number;
}

export interface CoordinationKol {
  name: string;
  wallet: string;
  /** v1.1 — Sum of SOL spent by this KOL (PRO+ sees buy_sol/sell_sol/exited). */
  buy_sol?: number;
  sell_sol?: number;
  /** v1.1 — True if sell_sol > buy_sol (net-flow-negative). */
  exited?: boolean;
}

export interface CoordinatedToken {
  token_mint: string;
  token_name: string | null;
  token_symbol: string | null;
  kol_count: number;
  total_buys: number;
  total_sells: number;
  net_sol_flow: number;
  signal: "accumulating" | "distributing";
  avg_winrate_7d: number | null;
  entry_rank_avg: number | null;
  unique_strategies: number;
  strategies: string[];
  first_buy_at: string;
  last_buy_at: string;
  time_to_consensus_sec: number;
  /** v1.1 — Peak density window (busiest N-minute stretch in the cluster). */
  peak_window_start?: string;
  peak_window_end?: string;
  peak_kols?: number;
  peak_buys?: number;
  /** v1.1 — Count of wallets that exited (net-flow-negative). */
  exited_count?: number;
  holders_count?: number;
  /** v1.1 — Composite 0–100 coordination score. */
  coordination_score?: number;
  /** v2.4 (2026-05-06) — market cap (USD) stamped on the cluster's chronologically-first KOL buy. */
  market_cap_usd_at_first_buy?: number | null;
  /** v2.4 — current market cap (USD), from token_prices. */
  market_cap_usd?: number | null;
  /** v2.4 — current last-trade price (USD). */
  last_price_usd?: number | null;
  kols?: CoordinationKol[];
}

export interface KolCoordinationResponse {
  coordination: CoordinatedToken[];
  /** v1.1 — Score formula version; bumped when weights change. */
  score_version?: string;
  /** v1.1 — Peak-density window used for this response. */
  window_minutes?: number;
  period?: string;
  min_kols?: number;
  _rid?: string;
}

// ─── Coordination alerts (v1.1) ─────────────────────────────────────────────

export type CoordinationDeliveryMode = "websocket" | "webhook" | "both";

export interface CoordinationAlertRule {
  id: string;
  name: string | null;
  min_kols: number;
  window_minutes: number;
  min_score: number;
  include_majors: boolean;
  cooldown_min: number;
  score_jump_break: number;
  delivery_mode: CoordinationDeliveryMode;
  webhook_url: string | null;
  /** v1.6 — Lower bound on entry MC (MC at the triggering trade). Tokens with unknown MC are dropped when set. */
  min_mc_usd?: number | null;
  /** v1.6 — Upper bound on entry MC. */
  max_mc_usd?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface CoordinationAlertCreateParams {
  name?: string;
  /** 2–50. Default: 5. */
  min_kols?: number;
  /** 1–60. Default: 15. */
  window_minutes?: number;
  /** 0–100. Default: 0. */
  min_score?: number;
  include_majors?: boolean;
  /** 1–1440 minutes. Default: 30. */
  cooldown_min?: number;
  /** Early re-fire when new score ≥ last_score + score_jump_break. 0–100. Default: 20. */
  score_jump_break?: number;
  /** Default: "websocket". */
  delivery_mode?: CoordinationDeliveryMode;
  /** Required when delivery_mode is "webhook" or "both". Must be HTTPS. */
  webhook_url?: string;
  /** v1.6 — Lower bound on entry MC. Drops triggers on tokens whose MC at the triggering trade is below this. */
  min_mc_usd?: number;
  /** v1.6 — Upper bound on entry MC. Drops triggers on tokens above this MC. */
  max_mc_usd?: number;
}

export interface CoordinationAlertUpdateParams {
  name?: string | null;
  min_kols?: number;
  window_minutes?: number;
  min_score?: number;
  include_majors?: boolean;
  cooldown_min?: number;
  score_jump_break?: number;
  delivery_mode?: CoordinationDeliveryMode;
  webhook_url?: string | null;
  is_active?: boolean;
  /** v1.6 — Pass null to clear; omit to leave unchanged. */
  min_mc_usd?: number | null;
  /** v1.6 — Pass null to clear; omit to leave unchanged. */
  max_mc_usd?: number | null;
}

export interface CoordinationAlertListResponse {
  rules: CoordinationAlertRule[];
  _rid?: string;
}

export interface CoordinationAlertCreateResponse {
  rule: CoordinationAlertRule;
  /** One-time HMAC secret. Save it — will not be shown again. */
  webhook_secret: string | null;
  note?: string;
}

export interface CoordinationAlertGetResponse {
  rule: CoordinationAlertRule;
}

export interface CoordinationAlertUpdateResponse {
  rule: CoordinationAlertRule;
}

export interface CoordinationAlertDeleteResponse {
  deleted: boolean;
}

// ─── Price alerts (v1.9) ────────────────────────────────────────────────────

export type PriceAlertDeliveryMode = "webhook" | "websocket" | "both";
export type PriceAlertStatus = "watching" | "dipped" | "recovered" | "expired";

export interface PriceAlertCreateParams {
  /** Solana mint address. */
  token_mint: string;
  /** Drop % threshold (0.01–99.99). Alert fires when MC drops below baseline × (1 − drop_pct/100). */
  drop_pct: number;
  /** Recovery % threshold (0.01–1000). After dip fires, alert fires again when MC rises above dip_low × (1 + recovery_pct/100). Optional. */
  recovery_pct?: number;
  /** Optional label. */
  name?: string;
  /** Default: "webhook". */
  delivery_mode?: PriceAlertDeliveryMode;
  /** Required when delivery_mode is "webhook" or "both". Must be HTTPS. */
  webhook_url?: string;
}

export interface PriceAlertUpdateParams {
  name?: string | null;
  delivery_mode?: PriceAlertDeliveryMode;
  webhook_url?: string | null;
  is_active?: boolean;
}

export interface PriceAlert {
  id: number;
  name: string | null;
  token_mint: string;
  token_symbol: string | null;
  baseline_mc_usd: number;
  drop_pct: number;
  recovery_pct: number | null;
  status: PriceAlertStatus;
  dip_low_mc_usd: number | null;
  dip_fired_at: string | null;
  delivery_mode: PriceAlertDeliveryMode;
  webhook_url: string | null;
  is_active: boolean;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface PriceAlertListResponse {
  alerts: PriceAlert[];
  _rid?: string;
}

export interface PriceAlertCreateResponse {
  alert: PriceAlert;
  /** One-time HMAC secret. Save it — will not be shown again. */
  webhook_secret: string | null;
  note?: string;
}

export interface PriceAlertGetResponse {
  alert: PriceAlert;
}

export interface PriceAlertUpdateResponse {
  alert: PriceAlert;
}

export interface PriceAlertDeleteResponse {
  deleted: boolean;
}

export interface PriceAlertEvent {
  id: number;
  alert_id: number;
  event_type: "dip" | "recovery";
  fired_at: string;
  token_mint: string;
  baseline_mc_usd: number;
  current_mc_usd: number;
  drop_pct_actual: number | null;
  dip_low_mc_usd: number | null;
  recovery_pct_actual: number | null;
  delivered: boolean;
}

export interface PriceAlertEventsParams {
  alert_id?: number;
  event_type?: "dip" | "recovery";
  since?: string;
  limit?: number;
}

export interface PriceAlertEventsResponse {
  events: PriceAlertEvent[];
  _rid?: string;
}

// ─── Scout leaderboard (v1.9) ──────────────────────────────────────────────

export type ScoutLeaderboardSort = "swarm_3plus_pct" | "n_first_touches_30d" | "swarm_5plus_pct" | "scout_score";

export interface ScoutLeaderboardParams {
  limit?: number;
  scout_tier?: ScoutTier;
  sort?: ScoutLeaderboardSort;
}

/** One row of `GET /kol/scouts/leaderboard`. */
export interface ScoutLeaderboardEntry {
  wallet: string;
  name: string | null;
  avatar_url: string | null;
  twitter_url: string | null;
  scout_tier: ScoutTier | null;
  first_touches_30d: number | null;
  avg_followers_4h: number | null;
  /** % of first touches that drew ≥3 other KOLs within 4h. */
  swarm_3plus_pct: number | null;
  /** % of first touches that drew ≥5 other KOLs within 4h. */
  swarm_5plus_pct: number | null;
  computed_at: string;
}

export interface ScoutLeaderboardResponse {
  scouts: ScoutLeaderboardEntry[];
  count: number;
  _rid?: string;
}

// ─── KOL consensus (v1.9) ──────────────────────────────────────────────────

/**
 * GET /tokens/{mint}/kol-consensus. FIX (2026-10-03 parity): the figures are
 * nested under `consensus` — that is what the route has always returned;
 * earlier versions of this type declared them at the top level, where they were
 * always undefined. With no KOL trades: `consensus: null`,
 * `total_kol_buyers: 0`, `total_kol_sellers: 0`, `complete: true`.
 */
export interface KolConsensusResponse {
  mint: string;
  current_mc_usd?: number | null;
  current_price_usd?: number | null;
  consensus: KolConsensus | null;
  /** Only on the no-trades answer (then 0). */
  total_kol_buyers?: number;
  total_kol_sellers?: number;
  complete?: boolean;
  _rid?: string;
}

/** The `consensus` block of {@link KolConsensusResponse}. */
export interface KolConsensus {
  total_kol_buyers: number;
  total_kol_sellers: number;
  /** Share of KOL buyers with >=1 recorded sell (any size) — NOT a full position exit. */
  kol_exit_rate: number | null;
  /** Accurately named copy of kol_exit_rate. */
  kol_any_sell_rate?: number | null;
  /** false when the trade read hit its row ceiling (numbers cover the oldest rows_scanned trades). */
  complete?: boolean;
  truncated?: boolean;
  rows_scanned?: number;
  /** Definition string for kol_exit_rate. */
  kol_exit_rate_definition?: string;
  total_trades?: number;
  net_flow_sol: number;
  total_buy_sol: number;
  total_sell_sol: number;
  first_kol_buy_at: string | null;
  last_kol_buy_at: string | null;
  first_touch_wallet: string | null;
  first_touch_at: string | null;
  median_entry_mc_usd: number | null;
  /** ULTRA only — individual buyer wallets. */
  buyers?: string[];
  /** ULTRA only — wallets that fully exited. */
  exited?: string[];
}

// ─── Peak history (v1.9) ───────────────────────────────────────────────────

/**
 * GET /tokens/{mint}/peak-history. FIX (2026-10-03 parity): the figures are
 * nested under `peak_history` (null with `found: false` for an unknown mint);
 * earlier versions of this type declared them at the top level, where they were
 * always undefined.
 */
export interface PeakHistoryResponse {
  mint: string;
  found: boolean;
  token?: { name: string | null; symbol: string | null; image_url: string | null };
  peak_history: PeakHistory | null;
  _rid?: string;
}

/** The `peak_history` block of {@link PeakHistoryResponse}. */
export interface PeakHistory {
  peak_mc_usd: number | null;
  peak_mc_updated_at: string | null;
  current_mc_usd: number | null;
  current_price_usd: number | null;
  decline_from_peak_pct: number | null;
  mc_at_bond: number | null;
  mc_1h_after_bond: number | null;
  mc_6h_after_bond: number | null;
  mc_24h_after_bond: number | null;
  mc_7d_after_bond: number | null;
  still_alive_1h: boolean | null;
  time_to_bond_minutes: number | null;
  deployed_at: string | null;
  bonded_at: string | null;
  mc_tracking_complete?: boolean | null;
}

// ─── Token top traders ──────────────────────────────────────────────────────

export interface TokenTopTradersParams {
  /** 1-25 on PRO, up to 100 on ULTRA+. */
  limit?: number;
  /** Rank axis. Default "pnl". */
  sort?: "pnl" | "roi";
  /** Lookback window in days (1-180, default 90). */
  window_days?: number;
  /** Minimum SOL bought to qualify (default 0.1). */
  min_bought_sol?: number;
  /** Page offset (default 0). */
  offset?: number;
}

/** One wallet in a top-traders response, enriched with KOL identity + alpha-wallet stats. */
export interface TokenTopTrader {
  rank: number;
  wallet: string;
  trades: number;
  buys: number;
  sells: number;
  bought_sol: number;
  sold_sol: number;
  /** Realized SOL PnL on the matched portion; cost basis per the response's `cost_method`. */
  realized_pnl_sol: number;
  /** null when still holding a token we cannot price (never valued at 0). */
  unrealized_pnl_sol: number | null;
  total_pnl_sol: number | null;
  held_value_sol: number | null;
  roi: number | null;
  still_holding: boolean;
  /** FIFO only (2026-10-14): tokens sold without an observed earlier buy (proceeds excluded from realized PnL). null under `average_cost`. */
  unmatched_sell_tokens?: number | null;
  /** FIFO only: every sold token matched an observed buy. null under `average_cost`. */
  cost_basis_complete?: boolean | null;
  first_trade_at: string;
  last_trade_at: string;
  is_kol: boolean;
  kol_name: string | null;
  is_alpha_tracked: boolean;
  bot_confidence: "low" | "medium" | "high" | "none" | null;
  historical_win_rate: number | null;
  historical_pnl_sol: number | null;
  historical_tokens: number | null;
  /** `known` / `partial` (some sells unattributed) / `unknown` (every sell unattributed: unknown, not a loss). */
  realized_status?: "known" | "partial" | "unknown";
  /** Sells whose proceeds went to another wallet. 0 when complete. */
  unattributed_sells?: number;
  /** Cost basis consumed by unattributed sells; not in realized_pnl_sol or ROI. */
  unknown_realized_cost_basis_sol?: number;
  /** FIFO only: trades whose SOL consideration is unknown. Null under average_cost. */
  unknown_consideration_trades?: number | null;
  /** FIFO only: tokens sold out of lots bought with unknown consideration. Null under average_cost. */
  unknown_cost_tokens_sold?: number | null;
  /** FIFO only: open tokens bought with unknown consideration (unrealized/total PnL then null). Null under average_cost. */
  open_unknown_cost_tokens?: number | null;
  cost_basis_evidence?: "verified" | "inferred" | "unknown";
  /** `inferred` = still_holding from the open FIFO position (no balance read); never `verified` here. */
  holding_evidence?: "verified" | "inferred" | "unknown";
}

export interface TokenTopTradersResponse {
  mint: string;
  sort: "pnl" | "roi";
  window_days: number;
  /** 2026-10-14: `"fifo"` = same cost basis as `/wallet/{address}/pnl`; `"average_cost"` = legacy fallback (overstates profit on unmatched sells). */
  cost_method?: "fifo" | "average_cost";
  cost_method_note?: string;
  traders: TokenTopTrader[];
  summary: {
    returned: number;
    known_kols: number;
    known_alpha_wallets: number;
    net_realized_pnl_sol: number;
  };
  /** Trade-coverage disclosure; when `in_scope` is false an empty `traders`
   *  list means "outside the write-gate", not "nobody traded". */
  coverage?: TradeCoverage;
  _rid?: string;
  data_contract?: DataContract;
  /** Empty when complete. */
  incomplete_reasons?: PnlIncompleteReason[];
}

// ─── Coordination history (v1.9) ───────────────────────────────────────────

export interface CoordinationHistoryParams {
  limit?: number;
  since?: string;
  min_score?: number;
}

/** One past coordination cluster (deduped per token) on `GET /kol/coordination/history`. */
export interface CoordinationHistoryEvent {
  token_mint: string;
  /** Most recent fire time for this token. */
  fired_at: string;
  /** Highest score observed across the token's fires. */
  coordination_score: number;
  total_fires: number;
  /** Distinct KOL wallets that bought the token. */
  kol_buyers: number;
  current_mc_usd: number | null;
  current_price_usd: number | null;
}

export interface CoordinationHistoryResponse {
  events: CoordinationHistoryEvent[];
  count: number;
  _rid?: string;
}

// ─── First-touch signal ─────────────────────────────────────────────────────

export type ScoutTier = "S" | "A" | "B" | "C";

export interface FirstTouchesParams {
  /** ISO datetime — return events strictly newer than this. Polling cursor. */
  since?: string;
  /** ISO datetime — return events strictly older than this. LEGACY pagination (skips same-timestamp rows); prefer `cursor`. */
  before?: string;
  /** PREFERRED pagination: `next_cursor` from the previous page — opaque strict keyset. Cannot be combined with `before`. */
  cursor?: string;
  /** 1–100. Default: 50 (BASIC capped at 20). */
  limit?: number;
  /** Single KOL wallet (32–44 base58 chars). */
  kol?: string;
  /** 0–100. */
  min_kol_winrate_7d?: number;
  /** v1.6 — Lower bound on market_cap_usd_at_first_buy. Touches with unknown MC are dropped when this is set. */
  min_mc_usd?: number;
  /** v1.6 — Upper bound on market_cap_usd_at_first_buy. */
  max_mc_usd?: number;
  /** Restrict to scouts of this tier or better (S > A > B > C). Requires n_first_touches_30d ≥ 30. */
  min_scout_tier?: ScoutTier;
  /** Lower the minimum sample size for scout scoring (default 30). */
  min_n_touches?: number;
  strategy?: "scalper" | "day_trader" | "swing_trader" | "hodler" | "mixed";
  token_age_max_min?: number;
  min_first_buy_sol?: number;
  /** Suffix-filter the token mint (e.g. "pump", "bonk"). */
  mint_suffix?: string;
  /** Shortcut filter sets — `scout` = min_scout_tier=B + min_n_touches=30 + token_age_max_min=60. */
  preset?: "scout" | "fresh_launch";
  /** Comma-separated includes — currently `followers_4h` (only computed for events ≥4h old). */
  include?: string;
}

export interface FirstTouchEvent {
  token_mint: string;
  token_symbol: string | null;
  token_name: string | null;
  token_image_url: string | null;
  first_buy_at: string;
  sol_amount: number | null;
  token_amount: number | null;
  tx_signature: string | null;
  token_age_minutes: number | null;
  first_kol: {
    /** Wallet address — only present on Ultra tier. */
    wallet?: string;
    name: string | null;
    twitter_url: string | null;
    winrate_7d: number | null;
    strategy: string | null;
    scout_tier: ScoutTier | null;
    /** Same as swarm_3plus_pct on the leaderboard. */
    scout_score: number | null;
    n_first_touches_30d: number | null;
  };
  followers_4h?: number;
  /** v2.4 (2026-05-06) — market cap (USD) stamped on the exact tx that fired the first KOL buy, joined via tx_signature. */
  market_cap_usd_at_first_buy?: number | null;
  /** v2.4 — token price (USD) at the same moment. */
  price_usd_at_first_buy?: number | null;
  /** v2.4 — current market cap (USD), from token_prices. */
  market_cap_usd?: number | null;
  /** v2.4 — current last-trade price (USD). */
  last_price_usd?: number | null;
}

export interface FirstTouchesResponse extends FreeTierDelayMeta {
  events: FirstTouchEvent[];
  count: number;
  /** LEGACY strict timestamp cursor — prefer `next_cursor`. */
  next_before: string | null;
  /** Pass as `cursor` for the next (older) page; null at the end. */
  next_cursor?: string | null;
  /** false only when the candidate feed is exhausted. */
  has_more?: boolean;
  /** Present when a filter was applied after the candidate fetch. */
  scan?: FeedScanInfo;
  /** Poll cursor — pass as `since` for only-newer rows. */
  next_since?: string | null;
  /** Echo of the `since` parameter. */
  since?: string | null;
  data_age_seconds: number | null;
  /** WebSocket channel (`kol:first_touches`) that pushes the same rows. */
  stream?: TokenFeedStreamPointer;
  _rid?: string;
}

export interface FirstTouchSubscriptionFilters {
  kol?: string;
  mint_suffix?: string;
  min_first_buy_sol?: number;
  min_scout_tier?: ScoutTier;
  min_n_touches?: number;
}

export interface FirstTouchSubscription {
  id: string;
  name: string | null;
  filters: FirstTouchSubscriptionFilters;
  delivery_mode: CoordinationDeliveryMode;
  webhook_url: string | null;
  /** v1.6 — Lower bound on first-touch MC. Pass null to clear. */
  min_mc_usd?: number | null;
  /** v1.6 — Upper bound on first-touch MC. Pass null to clear. */
  max_mc_usd?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface FirstTouchSubscriptionCreateParams {
  name?: string;
  filters?: FirstTouchSubscriptionFilters;
  /** Default: "webhook". */
  delivery_mode?: CoordinationDeliveryMode;
  /** Required when delivery_mode is "webhook" or "both". Must be HTTPS. */
  webhook_url?: string;
  /** v1.6 — Lower bound on first-touch MC. */
  min_mc_usd?: number;
  /** v1.6 — Upper bound on first-touch MC. */
  max_mc_usd?: number;
}

export interface FirstTouchSubscriptionUpdateParams {
  name?: string | null;
  filters?: FirstTouchSubscriptionFilters;
  delivery_mode?: CoordinationDeliveryMode;
  webhook_url?: string | null;
  is_active?: boolean;
  /** v1.6 — Pass null to clear; omit to leave unchanged. */
  min_mc_usd?: number | null;
  /** v1.6 — Pass null to clear; omit to leave unchanged. */
  max_mc_usd?: number | null;
}

export interface FirstTouchSubscriptionListResponse {
  subscriptions: FirstTouchSubscription[];
  _rid?: string;
}

export interface FirstTouchSubscriptionCreateResponse {
  subscription: FirstTouchSubscription;
  /** One-time HMAC secret. Save it — will not be shown again. */
  webhook_secret: string | null;
  note?: string;
}

export interface FirstTouchSubscriptionGetResponse {
  subscription: FirstTouchSubscription;
}

export interface FirstTouchSubscriptionUpdateResponse {
  subscription: FirstTouchSubscription;
}

export interface FirstTouchSubscriptionDeleteResponse {
  ok: boolean;
}

export type KolPairsPeriod = "7d" | "30d";
export type KolHotTokensPeriod = "1h" | "6h";
export type KolTimingPeriod = "7d" | "30d";
export type KolPnlPeriod = "7d" | "30d" | "90d" | "180d";
export type KolTrendingPeriod = "5m" | "15m" | "30m" | "1h" | "2h" | "4h" | "12h";

export interface KolPairsParams {
  /** Time period. Default: "7d". */
  period?: KolPairsPeriod;
  /** Minimum shared tokens to qualify (1–20). Default: 3. */
  min_shared?: number;
  /** Max results (1–50). Default: 20. */
  limit?: number;
}

export interface KolPair {
  kol_a: { name: string; wallet?: string };
  kol_b: { name: string; wallet?: string };
  shared_token_count: number;
  agreement_rate?: number;
  shared_tokens?: string[];
}

export interface KolPairsResponse {
  pairs: KolPair[];
  period: string;
  min_shared: number;
  _rid?: string;
}

export interface KolTimingParams {
  /** Time period. Default: "30d". */
  period?: KolTimingPeriod;
}

export interface KolTimingProfile {
  tokens_traded: number;
  positions_closed: number;
  avg_hold_minutes: number | null;
  median_hold_minutes?: number | null;
  pct_closed_1h?: number | null;
  pct_closed_6h?: number | null;
  pct_closed_24h?: number | null;
  avg_buy_size_sol?: number | null;
  avg_sell_size_sol?: number | null;
  most_active_hours?: number[] | null;
  hour_distribution?: Record<string, number> | null;
}

export interface KolTimingResponse {
  kol: { name: string; wallet?: string };
  timing: KolTimingProfile;
  period: string;
}

export interface KolHotTokensParams {
  /** Time period. Default: "6h". */
  period?: KolHotTokensPeriod;
  /** Minimum KOL buyers (1–20). Default: 1. */
  min_kols?: number;
  /** Max results (1–50). Default: 20. */
  limit?: number;
  /** Minimum average 7d win rate across KOL buyers (0–100). */
  min_avg_winrate?: number;
  /** Require at least 2 distinct strategy tags among the KOLs. */
  unique_strategies?: boolean;
}

export interface HotToken {
  token_mint: string;
  token_symbol: string;
  token_name: string;
  kols_total: number;
  kols_recent: number;
  acceleration: number;
  total_buy_sol: number;
  total_sell_sol: number;
  net_flow: number;
  first_kol_buy_age_minutes: number | null;
  kols?: { name: string; wallet?: string }[] | null;
  token_image_url?: string | null;
  first_kol_buy_at?: string | null;
  last_kol_buy_at?: string | null;
  time_to_consensus_sec?: number | null;
  avg_winrate_7d?: number | null;
  entry_rank_avg?: number | null;
  unique_strategies?: number | null;
  strategies?: string[] | null;
  /** KOL sells whose SOL proceeds are unknown, left out of total_sell_sol and net flow (never 0 SOL). Null = not measured. */
  unknown_proceeds_sells?: number | null;
  /** False when unknown_proceeds_sells > 0 (real sell volume is higher). Null = not measured. */
  sell_sol_complete?: boolean | null;
}

export interface KolHotTokensResponse {
  hot_tokens: HotToken[];
  period: string;
  min_kols: number;
  _rid?: string;
}

export interface KolPnlParams {
  /** Time period. Default: "30d". */
  period?: KolPnlPeriod;
}

export interface KolPnlSummary {
  realized_pnl_sol: number;
  total_volume_sol: number;
  tokens_traded: number;
  closed_positions: number;
  open_positions: number;
  win_count: number;
  loss_count: number;
  win_rate: number | null;
  profit_factor: number | null;
  best_trade_pnl_sol: number;
  worst_trade_pnl_sol: number;
  avg_roi_pct: number | null;
  avg_hold_minutes: number;
  median_hold_minutes: number;
  max_drawdown_sol: number;
}

export interface KolPnlCurvePoint {
  date: string;
  day_pnl: number;
  cumulative_pnl: number;
  trades: number;
  /** Sells with unknown proceeds on this day. */
  unknown_sells?: number;
}

export interface KolClosedPosition {
  token_mint: string;
  token_symbol: string;
  token_name: string;
  buy_count: number;
  sell_count: number;
  bought_sol: number;
  sold_sol: number;
  pnl_sol: number;
  roi_pct: number;
  hold_minutes: number;
  result: "win" | "loss";
  first_trade: string;
  last_trade: string;
  /** `unknown` = a sell of this position has unknown proceeds. */
  realization_status?: "known" | "unknown";
  unknown_proceeds_sells?: number;
}

export interface KolOpenPosition {
  token_mint: string;
  token_symbol: string;
  token_name: string;
  buy_count: number;
  bought_sol: number;
  /** Current value of the remaining position, SOL (0 when unpriced — check `is_priced`). */
  held_value_sol?: number;
  unrealized_pnl_sol?: number;
  /** false = no live price for this token, so held_value_sol / unrealized_pnl_sol are not a valuation. */
  is_priced?: boolean;
  first_buy_at: string;
}

export interface KolPnlResponse {
  kol: { name: string; wallet?: string | null; twitter_url?: string | null; strategy_tag?: string | null };
  summary: KolPnlSummary;
  pnl_curve?: KolPnlCurvePoint[] | null;
  closed_positions?: KolClosedPosition[] | null;
  open_positions?: KolOpenPosition[] | null;
  period: string;
  /** Sells with unknown proceeds in the window. 0 when complete. */
  unknown_proceeds_sells?: number;
  /** Positions with a sell of unknown proceeds, excluded from realized PnL / win rate / ROI. 0 when complete. */
  unknown_realizations?: number;
  /** Empty when complete. */
  incomplete_reasons?: Array<"proceeds_unattributed" | (string & {})>;
}

export interface KolTrendingParams {
  /** Time period. Default: "1h". Sub-hour periods (5m/15m/30m) require PRO/ULTRA. */
  period?: KolTrendingPeriod;
  /** Minimum KOL buyers (1–20). Default: 1. */
  min_kols?: number;
  /** Max results (1–50). Default: 20. */
  limit?: number;
}

export interface TrendingToken {
  token_mint: string;
  token_symbol: string;
  token_name: string;
  buy_volume_sol: number;
  sell_volume_sol: number;
  net_flow_sol: number;
  buy_count: number;
  sell_count: number;
  kol_count: number;
  latest_buy_age_minutes: number | null;
  token_image_url?: string;
  first_buy_at?: string;
  latest_buy_at?: string;
  kols?: { name: string; wallet?: string }[];
}

export interface KolTrendingResponse {
  trending: TrendingToken[];
  period: string;
  min_kols: number;
  _rid?: string;
}

/** One KOL on `GET /kol/tokens/{mint}` (up to 50, by net flow). SOL figures. */
export interface KolTokenKol {
  name: string;
  wallet: string;
  buy_count: number;
  sell_count: number;
  /** SOL this KOL spent buying the token. */
  total_bought: number;
  /** SOL this KOL received selling the token. */
  total_sold: number;
  net_sol: number;
  position: "net_buyer" | "net_seller" | "neutral";
  first_trade: string;
  last_trade: string;
}

/** `GET /kol/tokens/{mint}` — what `client.kol.token()` returns. */
export interface KolTokenActivity extends FreeTierDelayMeta {
  token_mint: string;
  summary: {
    kol_count: number;
    total_bought_sol: number;
    total_sold_sol: number;
    net_flow_sol: number;
    signal: "accumulating" | "distributing";
  };
  kols: KolTokenKol[];
  _rid?: string;
  /** @deprecated Never sent by the API — use `token_mint`. */
  mint?: string;
  /** @deprecated Never sent by the API. */
  token_name?: string | null;
  /** @deprecated Never sent by the API. */
  token_symbol?: string | null;
  /** @deprecated Never sent by the API — use `kols`. */
  kol_buyers?: string[];
  /** @deprecated Never sent by the API — use `kols`. */
  kol_sellers?: string[];
  /** @deprecated Never sent by the API. */
  buy_count?: number;
  /** @deprecated Never sent by the API. */
  sell_count?: number;
  /** @deprecated Never sent by the API — use `summary`. */
  total_sol_volume?: number;
  /** @deprecated Never sent by the API. */
  recent_trades?: KolTrade[];
}

// ─── KOL entry-order ─────────────────────────────────────────────────────────

export interface KolEntryOrderParams {
  /** Max entries to return (1–100). Default: 50. */
  limit?: number;
}

export interface KolTokenTradesParams {
  /** 1–200, default 100. BASIC is clamped to 20. */
  limit?: number;
  action?: "buy" | "sell";
  /** Only this KOL wallet. */
  kol?: string;
  /** ISO time: only trades strictly after it. */
  since?: string;
  /** `next_cursor` from the previous page. */
  cursor?: string;
}

/** One stored KOL trade on a token. */
export interface KolTokenTrade {
  id: string;
  kol_name: string | null;
  kol_twitter: string | null;
  wallet: string;
  action: "buy" | "sell";
  sol_amount: number | null;
  token_amount: number | null;
  price_usd_at_trade: number | null;
  market_cap_usd_at_trade: number | null;
  tx_signature: string | null;
  traded_at: string;
}

/** `GET /kol/tokens/{mint}/trades` — every stored KOL trade on one token, newest first, keyset paged. */
export interface KolTokenTradesResponse {
  token_mint: string;
  trades: KolTokenTrade[];
  count: number;
  /** Distinct KOL addresses on this page. */
  kols_on_page: number;
  next_cursor: string | null;
  /** Exact (limit + 1 probe). */
  has_more: boolean;
  note?: string;
  _rid?: string;
}

export interface KolEntryOrderEntry {
  rank: number;
  kol_name: string | null;
  kol_twitter: string | null;
  wallet: string;
  strategy_tag: KolStrategy | string | null;
  auto_strategy_tag: KolStrategy | string | null;
  winrate_7d: number | null;
  winrate_30d: number | null;
  early_entry_pct_30d: number | null;
  percentile_pnl_7d?: number | null;
  percentile_winrate_7d?: number | null;
  first_buy_at: string;
  seconds_after_first: number;
  sol_amount: number;
  token_amount: number;
  tx_signature?: string;
}

export interface KolEntryOrderResponse {
  token_mint: string;
  token_name: string | null;
  token_symbol: string | null;
  total_kol_buyers: number;
  first_buy_at: string;
  last_buy_at: string;
  span_sec: number;
  entries: KolEntryOrderEntry[];
}

// ─── KOL compare ─────────────────────────────────────────────────────────────

export interface KolCompareParams {
  /** 2–5 Solana wallet addresses. Tier limit: BASIC=2, PRO=4, ULTRA=5. */
  wallets: string[];
}

export interface KolCompareProfile {
  wallet: string;
  found: boolean;
  name?: string;
  twitter_url?: string | null;
  strategy_tag?: KolStrategy | string | null;
  auto_strategy_tag?: KolStrategy | string | null;
  winrate_7d?: number | null;
  winrate_30d?: number | null;
  avg_roi_7d?: number | null;
  avg_roi_30d?: number | null;
  profit_factor_7d?: number | null;
  profit_factor_30d?: number | null;
  pnl_7d?: number | null;
  pnl_30d?: number | null;
  early_entry_pct_30d?: number | null;
  consistency_7d?: number | null;
  median_hold_minutes_30d?: number | null;
  closed_positions_7d?: number;
  closed_positions_30d?: number;
  is_heating_up?: boolean;
  is_cold?: boolean;
  percentile_pnl_7d?: number | null;
  percentile_winrate_7d?: number | null;
  percentile_pnl_30d?: number | null;
  percentile_winrate_30d?: number | null;
  percentile_early_entry_30d?: number | null;
  /** Where strategy_tag comes from: `classifier_076` = the roster classifier; otherwise the auto tag and its method. */
  strategy_tag_source?: "classifier_076" | "fifo_auto_v2" | "in_window_auto_512" | null;
  /** `fifo_auto_v2` = median hold of known FIFO lots; `in_window_auto_512` = first buy to first sell per token in 30 days. */
  auto_strategy_tag_source?: "fifo_auto_v2" | "in_window_auto_512";
  /** `fifo_full_history` = full-history FIFO; `unavailable` = no FIFO computation within 2 h (winrate_* null, never 0). Absent = the in-window method. */
  winrate_method?: "fifo_full_history" | "unavailable";
  winrate_rule_version?: string | null;
  winrate_definition?: string;
  /** When the FIFO win rate was computed (at most 2 h before it is served). */
  winrate_computed_at?: string | null;
  /** Minimum known closed positions before a win rate is published. */
  winrate_min_known?: number;
  /** Status of winrate_30d. */
  winrate_status?: KolWinrateStatus;
  winrate_status_7d?: KolWinrateStatus;
  winrate_status_30d?: KolWinrateStatus;
  /** Win-rate denominator: completed buy lots whose realization is proven. */
  closed_positions_known_7d?: number;
  closed_positions_known_30d?: number;
  /** All completed buy lots: known + unknown realizations. */
  closed_positions_all_7d?: number;
  closed_positions_all_30d?: number;
  /** Closed positions whose realization is unproven: never a win or loss, not in the denominator. */
  unknown_realizations_7d?: number;
  unknown_realizations_30d?: number;
  /** Per reason: opening_inventory_unproven / consideration_unknown / closure_unproven. */
  unknown_by_reason_30d?: Record<string, number> | null;
  /** Positions excluded from pnl_7d for unknown proceeds. */
  pnl_unknown_realizations_7d?: number;
  /** (KOL, token) positions with a sell of unknown proceeds, excluded from realized PnL / win rate / ROI. */
  unknown_realizations?: number;
  /** KOL sells with unknown proceeds in the window. 0 when complete. */
  unknown_proceeds_sells?: number;
  /** Empty when complete. */
  incomplete_reasons?: Array<"proceeds_unattributed" | (string & {})>;
}

export interface KolCompareOverlapToken {
  token_mint: string;
  token_symbol: string | null;
  token_name: string | null;
  wallets: string[];
  buy_count: number;
}

export interface KolCompareResponse {
  profiles: KolCompareProfile[];
  /** Tokens bought by 2+ of the provided wallets in the last 30d (PRO+ only). */
  overlap?: KolCompareOverlapToken[];
  /** `overlap` is the top 25 of `total` qualifying tokens over the full 30 d window; `total: null` = the aggregate failed (unknown, not 0). */
  overlap_meta?: { window_start: string; min_wallets: number; total: number | null; returned: number; has_more: boolean | null; complete: boolean };
}

// ─── KOL alerts ──────────────────────────────────────────────────────────────

export type KolAlertType = "consensus_cluster" | "fresh_token_kol_buy" | "heating_up";
export type KolAlertWindow = "1h" | "6h" | "24h";
export type KolAlertSeverity = "low" | "medium" | "high";

export interface KolAlertsParams {
  /** Detection window. Default: "6h". */
  window?: KolAlertWindow;
  /** Max alerts to return (1–100). Default: 30. */
  limit?: number;
  /** Restrict to specific alert types (default: all). */
  types?: KolAlertType[];
}

export interface KolAlert {
  type: KolAlertType | string;
  severity: KolAlertSeverity | string;
  detected_at: string | null;
  // Shape varies by type — these are common fields flattened from the API response.
  token_mint?: string;
  token_symbol?: string | null;
  token_name?: string | null;
  wallet?: string;
  kol_name?: string | null;
  kol_twitter?: string | null;
  // consensus_cluster
  kol_count?: number;
  net_sol_flow?: number;
  signal?: "accumulating" | "distributing";
  time_to_consensus_sec?: number | null;
  first_buy_at?: string | null;
  kols?: string[] | Array<{ name: string; wallet?: string }>;
  // fresh_token_kol_buy
  token_age_minutes?: number;
  kol_winrate_7d?: number | null;
  kol_percentile_pnl_7d?: number | null;
  sol_amount?: number;
  // heating_up
  strategy_tag?: KolStrategy | string | null;
  winrate_7d?: number | null;
  pnl_7d?: number;
  closed_positions_7d?: number;
  percentile_pnl_7d?: number | null;
  // Any additional fields flattened from the wire payload.
  [key: string]: unknown;
}

export interface KolAlertsResponse {
  alerts: KolAlert[];
  count: number;
  window: string;
  types: string[];
  _rid?: string;
}

// ─── Deployer Hunter types ────────────────────────────────────────────────────

export type DeployerTier = "elite" | "good" | "moderate" | "rising" | "cold" | "unranked";
export type DeployerSortField =
  | "bonding_rate"
  | "recent_bond_rate"
  | "total_bonded"
  | "last_deploy_at";
export type AlertPeriod = "7d" | "30d" | "all";
export type BestTokensPeriod = "7d" | "30d" | "all";

export interface DeployerLeaderboardParams extends PaginationParams {
  /** Filter by tier. */
  tier?: DeployerTier;
  /** Sort field. Default: "bonding_rate". */
  sort?: DeployerSortField;
  /** Max results (1–50). Default: 20. */
  limit?: number;
}

export interface DeployerTokensParams extends PaginationParams {
  /** Max results (1–50). Default: 20. */
  limit?: number;
  /** true = only tokens that graduated (bonded_at set); total / has_more count the bonded set. */
  only_bonded?: boolean;
  /** Opt in to `launches_24h` (distinct launches observed in our index over a rolling UTC 24 h window). */
  include_launches_24h?: boolean;
}

/**
 * Launches observed in OUR index over a rolling UTC 24 h window. Indexed
 * observations only, not a chain-complete count. `count` is null (never 0)
 * unless `status` is `"observed"`.
 */
export interface DeployerLaunches24h {
  window_start: string;
  window_end: string;
  count: number | null;
  status: "observed" | "source_unavailable" | "over_budget" | "source_incomplete" | "untracked_deployer";
  completeness: "indexed_observations_only";
  provenance?: string;
  row_cap_per_source?: number;
  source_rows?: { bonded?: number; pending?: number };
}

export interface DeployerAlertsParams extends PaginationParams {
  /** ISO 8601 datetime — return alerts since this time. */
  since?: string;
  /** LEGACY cursor — return alerts strictly older than this ISO 8601 timestamp (skips same-timestamp siblings). Prefer `cursor`. */
  before?: string;
  /** PREFERRED pagination: `next_cursor` from the previous page — opaque strict (created_at, id) keyset. Not combinable with `before` / `offset`. */
  cursor?: string;
  /** Only alerts for this token mint. */
  token_mint?: string;
  /** Max results (1–50). Default: 20. */
  limit?: number;
  /**
   * Filter alerts by deployer tier.
   * **PRO/ULTRA only** — BASIC subscribers passing this receive HTTP 403.
   */
  tier?: DeployerTier;
  /** Filter by alert_type (e.g. "new_deploy", "bonded"). */
  alert_type?: string;
  /** Filter by alert priority. */
  priority?: "high" | "medium" | "low";
  /** Only alerts where at least N KOLs bought the token (post-filter against the enriched kol_buys.count). */
  min_kol_buys?: number;
}

export interface DeployerAlertStatsParams {
  /** Time window. Default: "all". */
  period?: AlertPeriod;
}

export interface BestTokensParams {
  /** Time window. Default: "7d". */
  period?: BestTokensPeriod;
  /** Max results (1–20). Default: 5. */
  limit?: number;
}

export interface RecentBondsParams {
  /** Max results (1–50). Default: 20. */
  limit?: number;
  /** ISO 8601 datetime — only bonds strictly newer than this timestamp. Pass `next_since` from the previous response for incremental polling. */
  since?: string;
  /** Filter by deployer tier. */
  tier?: DeployerTier;
  /** Only bonds that reached at least this peak market cap (USD). */
  peak_mc_min?: number;
}

export interface DeployerTierCounts {
  elite: number;
  good: number;
  rising: number;
}

export interface DeployerStats {
  tracked_count: number;
  signals_today: number;
  bonds_detected: number;
  bond_rate: number;
  tiers: DeployerTierCounts;
  /** Average market cap (USD) at alert time per tier, last 30 d. Values are null (unknown, never 0) when `mc_at_alert_complete` is false. */
  avg_mc_at_alert_usd_30d?: { elite: number | null; good: number | null; rising: number | null } | null;
  /** Alerts behind each average (every alert in the 30 d window). null when the aggregate failed. */
  mc_at_alert_samples_30d?: { elite: number | null; good: number | null; rising: number | null } | null;
  mc_at_alert_window_start?: string;
  /** false = the per-tier MC aggregate failed; the two maps above are unknown. */
  mc_at_alert_complete?: boolean;
  coverage?: TradeCoverage;
  _rid?: string;
}

export interface DeployerSummary {
  wallet_address: string;
  tier: DeployerTier;
  bonding_rate?: number | null;
  total_bonded?: number | null;
  recent_outcomes?: string | null;
  recent_bond_rate?: number | null;
  total_tokens_deployed?: number | null;
  /** Peak market cap (USD) of this deployer's best token to date. Populated on alert rows. */
  best_token_peak_mc?: number | null;
  /** Fraction of the deployer's labeled tokens that ran (peak >=60min after deploy) vs dumped. */
  runner_rate?: number | null;
  /** Confidence denominator; gate on >=3. */
  labeled_tokens?: number | null;
  avg_time_to_bond_minutes?: number | null;
  /** Populated on alert rows. */
  instant_bonds?: number | null;
  /** Count of labeled tokens that ran. Populated on alert rows. */
  runner_tokens?: number | null;
}

export interface DeployerLeaderboardEntry {
  id: string;
  wallet_address: string;
  tier: DeployerTier;
  bonding_rate: number;
  recent_bond_rate: number;
  total_tokens_deployed: number;
  total_bonded: number;
  last_deploy_at?: string | null;
  recent_outcomes?: string | null;
  avg_time_to_bond_minutes?: number | null;
  /** Fraction of the deployer's labeled tokens that ran (peak >=60min after deploy) vs dumped. */
  runner_rate?: number | null;
  /** Confidence denominator; gate on >=3. */
  labeled_tokens?: number | null;
  best_token_peak_mc?: number | null;
  avg_peak_mc?: number | null;
  last_bond_at?: string | null;
  is_tracked?: boolean | null;
  label?: string | null;
  first_seen_at?: string | null;
}

export interface DeployerLeaderboardResponse {
  deployers: DeployerLeaderboardEntry[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
  _rid?: string;
}

export interface DeployerToken {
  mint: string;
  name: string | null;
  symbol: string | null;
  bonded: boolean;
  deployed_at: string;
  bonded_at: string | null;
  peak_market_cap_usd: number | null;
}

/** A LaunchLab (bonk) / bags token from our own DB on GET /deployer-hunter/{wallet}. */
export interface DeployerLaunchpadToken {
  mint: string;
  name: string | null;
  symbol: string | null;
  /** e.g. "launchlab" (bonk) | "bags". */
  launchpad: string;
  /** Graduated / bonded. */
  complete: boolean;
  deployed_at: string;
  bonded_at: string | null;
  peak_market_cap: number | null;
}

/**
 * One entry of `pump_tokens` on `GET /deployer-hunter/{wallet}` — passed through
 * from the live pump.fun API, so every field is optional and the object may carry
 * more keys than listed here.
 */
export interface DeployerPumpToken {
  mint?: string;
  name?: string;
  symbol?: string;
  image_uri?: string;
  creator?: string;
  /** Unix ms. */
  created_timestamp?: number;
  /** Bonded / graduated. */
  complete?: boolean;
  ath_market_cap?: number;
  usd_market_cap?: number;
  market_cap?: number;
  reply_count?: number;
  pool_address?: string;
  pump_swap_pool?: string;
  [key: string]: unknown;
}

/** One token row of `GET /deployer-hunter/{wallet}/tokens`. */
export interface DeployerTokenRow {
  id: string;
  token_mint: string;
  token_name: string | null;
  token_symbol: string | null;
  deployed_at: string;
  bonded_at: string | null;
  time_to_bond_minutes: number | null;
  peak_market_cap: number | null;
  mc_at_bond: number | null;
  market_cap_at_alert: number | null;
  alerted_at: string | null;
  /** create → migrate within ~90 s (curve filled by a bundle). */
  instant_bond: boolean;
}

/** The `deployers` row inside {@link DeployerProfileResponse}. */
export interface DeployerProfileRow {
  id: string;
  wallet_address: string;
  total_tokens_deployed: number;
  total_bonded: number;
  instant_bonds: number | null;
  bonding_rate: number | null;
  recent_bond_rate: number | null;
  tier: DeployerTier | null;
  is_tracked: boolean;
  avg_time_to_bond_minutes: number | null;
  best_token_peak_mc: number | null;
  avg_peak_mc: number | null;
  recent_outcomes: unknown;
  /** Fraction of labeled tokens that ran (peak ≥ 60 min). Gate on `labeled_tokens` ≥ 3. */
  runner_rate: number | null;
  runner_tokens: number | null;
  labeled_tokens: number | null;
  post_bond_survival_rate: number | null;
  post_bond_2x_rate: number | null;
  post_bond_labeled_count: number | null;
  first_seen_at: string | null;
  last_deploy_at: string | null;
  last_bond_at: string | null;
  label: string | null;
}

/**
 * `GET /deployer-hunter/{wallet}` — what `client.deployer.profile()` returns.
 * The route has always nested the deployer row under `deployer` (null with
 * `is_deployer: false` for an untracked wallet); the earlier flat
 * {@link DeployerProfile} return type described fields that were undefined at runtime.
 */
export interface DeployerProfileResponse {
  is_deployer: boolean;
  /** Only on the `is_deployer: false` answer. */
  wallet?: string;
  deployer: DeployerProfileRow | null;
  /** Aggregated from the live pump.fun API (not our DB); null when not a deployer. */
  pump_stats: { total: number; bonded: number; bondingRate: number; bestAthMc: number; avgAthMc: number } | null;
  /** Raw pump.fun API token list (pump.fun-launched tokens only). */
  pump_tokens: DeployerPumpToken[];
  /** true when the pump.fun API read failed (pump_tokens is then empty); null on the not-a-deployer answer. */
  pump_error: boolean | null;
  /** Our own LaunchLab/bonk + bags tokens for this deployer. */
  launchpad_tokens: DeployerLaunchpadToken[];
  /** PRO+ funding evidence; absent below PRO or when the feature is off. */
  funding?: Record<string, unknown>;
  funding_features?: Record<string, unknown>;
  /** PRO+ capital intelligence; absent when disabled. */
  capital_intelligence?: Record<string, unknown>;
  _rid?: string;
  data_contract?: DataContract;
}

/** @deprecated Not what GET /deployer-hunter/{wallet} returns — use {@link DeployerProfileResponse}. Kept for source compatibility. */
export interface DeployerProfile {
  wallet: string;
  tier: DeployerTier;
  bonding_rate: number;
  recent_bond_rate: number;
  total_deployed: number;
  total_bonded: number;
  last_deploy_at: string | null;
  first_seen: string | null;
  /** Fraction of the deployer's labeled tokens that ran (peak >=60min after deploy) vs dumped. */
  runner_rate?: number | null;
  /** Confidence denominator; gate on >=3. */
  labeled_tokens?: number | null;
  avg_time_to_bond_minutes?: number | null;
  tokens?: DeployerToken[] | null;
}

/** `GET /deployer-hunter/{wallet}/tokens` — what `client.deployer.tokens()` returns. */
export interface DeployerTokensResponse {
  tokens: DeployerTokenRow[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
  /** Only on the untracked-wallet answer (`is_deployer: false`, empty `tokens`). */
  is_deployer?: boolean;
  wallet?: string;
  coverage?: TradeCoverage;
  /** Present only with `include_launches_24h: true`. */
  launches_24h?: DeployerLaunches24h;
  _rid?: string;
  /** @deprecated Never sent by the API — use `tokens.length`. */
  count?: number;
}

export interface KolBuysSummary {
  count: number;
  total_sol: number;
  /** KOLs that bought. */
  kols: string[];
}

export interface DeployerAlert {
  id: string;
  token_mint: string;
  token_name?: string | null;
  token_symbol?: string | null;
  alert_type: string;
  title: string;
  message: string;
  priority: string;
  created_at: string;
  market_cap_at_alert?: number | null;
  /** Deployer wallet's SOL balance at alert time, in SOL. Null when unknown. */
  deployer_sol_balance?: number | null;
  /** Launchpad the token was deployed on. */
  launchpad?: string | null;
  deployers: DeployerSummary;
  kol_buys?: KolBuysSummary | null;
}

export interface DeployerAlertsResponse extends FreeTierDelayMeta {
  alerts: DeployerAlert[];
  limit: number;
  offset: number;
  /** LEGACY strict timestamp cursor — pass as `before`. Prefer `next_cursor`. */
  next_before?: string | null;
  /** Pass as `cursor` for the next (older) page; null at the end. */
  next_cursor?: string | null;
  /** false only when the candidate feed is exhausted. */
  has_more?: boolean;
  /** false only if kol_buys could not be aggregated exactly (counts are then lower bounds). */
  kol_buys_complete?: boolean;
  /** Present with min_kol_buys. */
  scan?: FeedScanInfo;
  data_age_seconds?: number | null;
  _rid?: string;
}

export interface BondRateStats {
  total_deploys: number;
  total_bonded: number;
  rate: number;
}

export interface MultiplierStats {
  total_with_mc: number;
  pct_2x: number;
  pct_5x: number;
  pct_10x: number;
  pct_50x: number;
  avg_multiplier: number;
  best_multiplier: number;
}

export interface TierStats {
  deploys: number;
  bonded: number;
  bond_rate: number;
  avg_multiplier?: number | null;
  total_with_mc: number;
}

export interface DeployerAlertStats {
  bond_rate: BondRateStats;
  multiplier: MultiplierStats;
  tiers: Record<string, TierStats>;
  period: string;
  /** Rows the multiplier/tier aggregates were computed over. */
  sampled_rows?: number;
  /** true = the population exceeded the internal row cap; the aggregates are a sample. */
  truncated?: boolean;
  _rid?: string;
}

export interface BestToken {
  id: string;
  token_mint: string;
  token_name?: string | null;
  token_symbol?: string | null;
  token_image_url?: string | null;
  bonded_at: string;
  peak_market_cap?: number | null;
  mc_at_bond?: number | null;
  market_cap_at_alert?: number | null;
  mc_multiplier?: number | null;
  deployer_wallet: string;
  deployer_tier: DeployerTier;
  alerted_at?: string | null;
}

export interface BestTokensResponse {
  tokens: BestToken[];
  period: string;
  limit: number;
  _rid?: string;
}

export interface RecentBond {
  id: string;
  token_mint: string;
  token_name?: string | null;
  token_symbol?: string | null;
  token_image_url?: string | null;
  deployed_at: string;
  bonded_at: string;
  time_to_bond_minutes?: number | null;
  peak_market_cap?: number | null;
  mc_at_bond?: number | null;
  /** create → migrate within ~90 s (curve filled by a bundle). */
  instant_bond?: boolean;
  deployers: DeployerSummary;
}

export interface RecentBondsResponse {
  tokens: RecentBond[];
  limit: number;
  /** Cursor for incremental polling — pass as `since` on the next call to fetch only newer bonds. */
  next_since?: string | null;
  _rid?: string;
}

export interface DeployerStreak {
  type: string;
  count: number;
}

export interface DeployerRollingRate {
  window_end: number;
  bond_rate: number;
}

export interface DeployerStretch {
  start_index: number;
  end_index: number;
  bond_rate: number;
}

export interface DeployerTrajectoryData {
  current_streak: DeployerStreak;
  longest_bond_streak: number;
  longest_fail_streak: number;
  rolling_bond_rates: DeployerRollingRate[];
  trend: string;
  avg_days_between_deploys: number | null;
  avg_recovery_tokens: number | null;
  best_stretch: DeployerStretch | null;
  worst_stretch: DeployerStretch | null;
  total_tokens_analyzed: number;
}

export interface DeployerTrajectoryResponse {
  deployer: {
    wallet_address: string;
    total_tokens_deployed: number;
    total_bonded: number;
    bonding_rate: number;
    recent_bond_rate: number;
    tier: string;
  };
  trajectory: DeployerTrajectoryData;
}

export interface DeployerHistoryParams {
  /** Number of daily snapshots to return (1–365). Default: 90. */
  limit?: number;
}

/** One day's reputation snapshot for a deployer — the state that was true on
 * `date`, so you can backtest "was this deployer elite when it launched token X?"
 * without look-ahead bias. */
export interface DeployerHistorySnapshot {
  date: string;
  tier: string;
  is_tracked: boolean;
  total_deployed: number;
  total_bonded: number;
  bonding_rate: number | null;
  recent_bond_rate: number | null;
  avg_peak_mc: number | null;
  best_token_peak_mc: number | null;
}

export interface DeployerHistoryResponse {
  is_deployer: boolean;
  wallet: string;
  snapshots: DeployerHistorySnapshot[];
}

export interface DeployerAsOfParams {
  /** YYYY-MM-DD (UTC). Default: today. Must be >= 2026-04-07 and not in the future. */
  date?: string;
}

/** The reputation snapshot current on the requested date — `snapshot_date` can be
 * earlier than `requested_date` (snapshots are write-on-change); `carried: true`
 * means the state was recorded earlier and had not changed by then. */
export interface DeployerAsOfSnapshot {
  snapshot_date: string;
  carried: boolean;
  tier: string | null;
  is_tracked: boolean | null;
  total_deployed: number | null;
  total_bonded: number | null;
  bonding_rate: number | null;
  recent_bond_rate: number | null;
  avg_peak_mc: number | null;
  best_token_peak_mc: number | null;
  captured_at: string | null;
}

export interface DeployerAsOfResponse {
  is_deployer: boolean;
  wallet: string;
  requested_date: string;
  /** true when a snapshot at or before requested_date exists. */
  as_of: boolean;
  /** null when no snapshot exists at or before requested_date — nothing is ever synthesized. */
  snapshot: DeployerAsOfSnapshot | null;
  first_snapshot_date: string | null;
  note: string;
}

/** sol / usdc are summed separately (never mixed); usd is null (not 0) when a SOL
 * amount exists and no SOL price was available. */
export interface DeployerRewardsMoney {
  sol: number;
  usdc: number;
  usd: number | null;
}

export interface DeployerRewardsRail extends DeployerRewardsMoney {
  count: number;
  first_at: string | null;
  last_at: string | null;
}

export interface DeployerRewardsSocial {
  platform: number;
  user_id: string;
}

export interface DeployerRewardsTopToken {
  mint: string;
  quote: "SOL" | "USDC";
  total: number;
  total_usd: number | null;
  to_self: number;
  to_self_usd: number | null;
  payouts: number;
  recipients: number;
  last_at: string;
}

export interface DeployerRewardsTopRecipient {
  address: string;
  quote: "SOL" | "USDC";
  total: number;
  total_usd: number | null;
  tokens: number;
  payouts: number;
  last_at: string;
  is_self: boolean;
  is_social_pda: boolean;
  social: DeployerRewardsSocial | null;
}

export interface DeployerRewardsResponse {
  wallet: string;
  is_deployer: boolean;
  /** Tokens attributed to this wallet in our token table — the universe `attributed`
   * is computed over. NOT the same count as the deployer profile's total deploys. */
  tokens_in_scope: number;
  collected: DeployerRewardsMoney & {
    direct_claims: DeployerRewardsRail & { window_days: number };
    social_claims: DeployerRewardsRail;
    share_payouts: DeployerRewardsRail & { tokens: number; on_own_tokens: DeployerRewardsMoney };
  };
  attributed: DeployerRewardsRail & {
    to_self: DeployerRewardsMoney;
    to_others: DeployerRewardsMoney;
    /** Share of attributed fees redirected away from the deployer, 0–100. Null with no attributed fees. */
    redirected_pct: number | null;
    tokens_with_payouts: number;
    distributions: number;
    recipients: number;
  };
  top_tokens: DeployerRewardsTopToken[];
  top_recipients: DeployerRewardsTopRecipient[];
  quote: { sol_usd: number | null };
  coverage: { payouts_since: string; direct_claims_window_days: number; note: string };
}

export type DeployerActivityEventType =
  | "launch" | "dev_buy" | "dev_sell" | "creator_transferred" | "fee_claim" | "funding_in" | "capital_out";

/**
 * One event of a deployer's activity timeline. Fields present depend on
 * `type`; addresses are raw facts of the concrete event, never identity claims.
 */
export interface DeployerActivityEvent {
  id:          string;
  type:        DeployerActivityEventType;
  /** Time of the event itself (the window applies to this). */
  at:          string;
  time_basis:  "chain" | "ingest" | "chain_or_ingest";
  /** dev transfer / dev trade rows restored after a delivery gap (history only, never delivered live). getBlock recovery has `time_basis: "chain"`; spool replay keeps the original receive time (`"ingest"`). */
  recovered?:          boolean;
  /** When the recovery wrote the row (only with `recovered: true`). */
  recovered_at?:       string | null;
  /** Received live but classified after a parked creator lookup (broad transfer source); `at` stays the receive time. */
  late_classified?:    boolean;
  /** Transfers aggregate per (tx, token, direction, actor): how many counterparties the aggregate has (null on rows written before 2026-10-06). */
  counterparty_count?: number | null;
  mint?:       string | null;
  name?:       string | null;
  symbol?:     string | null;
  launchpad?:  string | null;
  bonded_at?:  string | null;
  /** launch: whether the creator paid the create fee (null = unknown). The payer address is never in this response. */
  fee_payer_is_creator?: boolean | null;
  external_fee_payer?:   boolean | null;
  dev_buy_sol?:          number | null;
  dev_buy_tokens?:       number | null;
  dev_buy_supply_pct?:   number | null;
  own_token?:  boolean;
  sol?:        number | null;
  tokens?:     number | null;
  price_usd?:  number | null;
  /** Realtime dev-event actor. PRO sees only direct developer events; ULTRA+ may also see proven linked-wallet events when identity stitching is released. */
  actor_wallet?: string | null;
  actor_role?: "deployer" | "linked_wallet" | null;
  /** Exact base-unit amount on persisted realtime dev events (decimal string; use BigInt()). */
  token_amount_raw?: string | null;
  supply_pct?: number | null;
  venue?: string | null;
  /** Raw transfer counterparty; never an identity claim. */
  counterparty?: string | null;
  counterparty_class?: string | null;
  /** Timeline source/projection marker for realtime dev events. */
  feed?: string | null;
  first_at?:   string | null;
  last_at?:    string | null;
  aggregate?:  boolean;
  from?:       string | null;
  to?:         string | null;
  direction?:  "in" | "out";
  initiated_by?: "creator" | "platform_admin" | "other_signer" | "unknown";
  tx?:         string;
  kind?:       "direct" | "social";
  amount_raw?: string | null;
  quote_mint?: string | null;
  source?:     string;
  recipient?:  string;
  asset?:      string;
  decimals?:   number | null;
  transfer_count?: number;
  sample_tx_ids?:  string[];
  first_tx?:   string | null;
}

export interface DeployerActivityFamilyCoverage {
  source:      string;
  retention:   string;
  scope?:      string;
  truncated:   boolean;
  loaded:      boolean;
  /** false: part of the window lies outside the online store (trade months only in the archive), or the boundary is unknown. */
  complete:    boolean;
  /** Earliest instant the online store answers this family completely. */
  complete_from: string | null;
  /** Before this instant events exist only in the archive (not served yet); null when the window does not cross it. */
  archive_required_before: string | null;
  boundary_known: boolean;
  /** Set when the family was not queried because it cannot apply (a wallet with no attributed launch has no dev trades). */
  skipped_reason?: "no_attributed_launch";
}

export interface DeployerActivityRange { from: string | null; to: string | null }

/** Requested vs online vs archive-only history (archive reads are a planned follow-up). */
export interface DeployerActivityHistoryPlan {
  requested:    DeployerActivityRange & { source: "since_param" | "plan_default" };
  effective:    DeployerActivityRange & { clamped: boolean; max_days: number | null };
  online:       DeployerActivityRange & { served: boolean };
  archive_only: (DeployerActivityRange & { served: boolean; reason: "archive_reads_not_enabled" }) | null;
}

/**
 * GET /deployer-hunter/{wallet}/activity — PRO+, KEYED (v1) only. Feature-flagged
 * server-side (503 `feature_disabled` until enabled).
 */
export interface DeployerActivityResponse {
  wallet:      string;
  is_deployer: boolean;
  deployer:    { tier: string | null; first_deploy_at: string | null; last_deploy_at: string | null } | null;
  plan:        { entitlement: "pro" | "ultra" | "business"; window_days: number | null; max_limit: number; history: DeployerActivityHistoryPlan };
  window:      { since: string | null; until: string; max_days: number | null; applies_to: "event_time" };
  events:      DeployerActivityEvent[];
  pagination:  { limit: number; requested_limit: number; limit_capped: boolean; next_cursor: string | null; has_more: boolean };
  coverage: {
    status:   "observed" | "partial";
    families: Record<string, DeployerActivityFamilyCoverage>;
    future_events_dropped: number;
    note:     string;
  };
  /** ULTRA/BUSINESS only, absent on PRO. Currently always not_available. */
  identity?: { status: "not_available"; reason: "identity_stitching_not_released"; note: string };
}

export interface DeployerActivityParams {
  /** Clamped server-side to 100 (PRO, ULTRA) or 500 (BUSINESS). */
  limit?:  number;
  cursor?: string;
  /** Requested window start (ISO 8601); clamped to the plan window. */
  since?:  string;
  /** Comma list of event types. */
  types?:  string;
}

// ─── Alpha wallet intelligence types ─────────────────────────────────────────

export type AlphaSort = "win_rate" | "pnl" | "roi";
export type AlphaPeriod = "7d" | "30d" | "all";

export interface AlphaLeaderboardParams {
  /** Time period. Default: "all". */
  period?: AlphaPeriod;
  /** Minimum tokens traded to qualify (1–20). Default: 5. */
  min_tokens?: number;
  /** Sort field. Default: "win_rate". */
  sort?: AlphaSort;
  /** Exclude medium/high bot-confidence wallets. Default: true. */
  exclude_bots?: boolean;
}

export interface AlphaWalletEntry {
  rank: number;
  wallet: string;
  tokens_traded: number;
  wins: number;
  losses: number;
  /** BASIC: integer %. PRO/ULTRA: decimal fraction 0–1 (4dp). */
  win_rate: number | null;
  net_pnl_sol: number;
  // PRO/ULTRA fields
  total_sol_bought?: number;
  total_sol_sold?: number;
  roi?: number | null;
  avg_rank?: number | null;
  best_rank?: number | null;
  total_buys?: number;
  total_sells?: number;
  last_seen?: string | null;
  // ULTRA fields
  bundle_rate?: number;
  buy_size_stddev?: number;
  active_hours?: number | null;
  bot_confidence?: string | null;
  /** Early-buyer pairs whose realization is unknown (unattributed sell): excluded from win_rate, net_pnl_sol and roi. Null before migration 511. */
  unknown_realizations?: number | null;
  /** SOL bought on those unknown-realization pairs, left out of net_pnl_sol and roi (neither a loss nor a gain). */
  unknown_cost_basis_sol?: number | null;
}

export interface AlphaLeaderboardResponse {
  leaderboard: AlphaWalletEntry[];
  total: number;
  period: string;
  sort: string;
  min_tokens: number;
  exclude_bots: boolean;
  _rid?: string;
}

export interface AlphaWalletPosition {
  token_mint: string;
  token_symbol: string | null;
  token_name: string | null;
  first_buy_at: string | null;
  last_trade_at: string | null;
  buy_count: number;
  sell_count: number;
  total_bought_sol: number;
  total_sold_sol: number;
  realized_pnl_sol: number;
  roi_pct: number | null;
  result: "win" | "loss" | "open";
}

export interface AlphaWalletBotSignal {
  signal: string;
  detail: string;
}

export interface AlphaWalletSummary {
  tokens_traded: number;
  wins: number;
  losses: number;
  win_rate: number | null;
  net_pnl_sol: number;
  total_vol_sol: number;
  roi: number | null;
  avg_rank: number | null;
  best_rank: number | null;
  bundle_rate: number;
  buy_size_stddev: number;
  active_hours: number | null;
  bot_confidence: string;
  night_only_activity: boolean;
}

export interface AlphaWalletResponse {
  /** @deprecated Not returned by the API. */
  wallet?: string;
  summary: AlphaWalletSummary;
  /** @deprecated Not returned by the API; use `tokens`. */
  positions?: AlphaWalletPosition[];
  /** @deprecated Not returned at this level. */
  bot_signals?: AlphaWalletBotSignal[];
  /** Early-buyer tokens of this wallet (the array the API returns). */
  tokens?: AlphaWalletToken[];
  coverage?: TradeCoverage;
}

export interface AlphaLinkedWallet {
  wallet_address: string;
  shared_tokens: number;
  /** Average seconds between the two wallets' trades on shared tokens. */
  avg_time_diff_secs: number;
  /** Average SOL-size difference between paired trades. */
  avg_sol_diff: number;
  similarity_score: number;
}

/** `GET /alpha/{wallet}/linked`. */
export interface AlphaLinkedResponse {
  wallet: string;
  /** Most similar co-trading wallets. */
  linked: AlphaLinkedWallet[];
  coverage?: TradeCoverage;
  _rid?: string;
  /** @deprecated Never sent by the API — the list is `linked`. */
  linked_wallets?: AlphaLinkedWallet[];
  /** @deprecated Never sent by the API — use `linked.length`. */
  total?: number;
}

export interface AlphaCapTableBuyer {
  rank: number;
  wallet: string;
  first_buy_sol: number;
  first_buy_at: string | null;
  is_bundle: boolean;
  is_kol: boolean;
  kol_name: string | null;
  bot_confidence: string | null;
  historical_win_rate: number | null;
  historical_pnl_sol: number | null;
  historical_tokens: number | null;
  /** 2026-10, only with `verify_current_balances: true` (ULTRA+): the current balance of this mint, read from chain. */
  balance_now?: BalanceNow;
  /** 2026-10, only with `verify_current_balances: true`: from the balance (not the swap ledger). */
  holding_status?: "verified_nonzero" | "verified_zero";
  /** 2026-10, only with `verify_current_balances: true`: zero balance although no sell is on the swap ledger. */
  exited_without_sell?: boolean;
  /** 2026-10, only with `include_scout_scores: true`: KOL buyers' scout score as of first_buy_at (no hindsight); null for non-KOLs. */
  scout_score?: { as_of: string; first_touches_30d: number; avg_followers_4h: number | null; swarm_3plus_pct: number | null; swarm_5plus_pct: number | null; scout_tier: "S" | "A" | "B" | "C" | null } | null;
  /** `unknown_consideration` = the first buy settled in a quote we cannot price; first_buy_sol is then null (never 0). */
  first_buy_sol_status?: "measured" | "unknown_consideration";
}

/** A wallet's current balance of one mint, read from chain (`getTokenAccountsByOwner`). `amount_raw` is a u64 decimal string. */
export interface BalanceNow {
  amount_raw: string;
  decimals: number | null;
  amount: string;
  holding: boolean;
  token_accounts: number;
  slot: number;
}

/** Balance-based held figures for a wallet cohort (bundle, bundle clusters, bundle share). Totals only when every wallet was read (`complete`). */
export interface BundleHeldNow {
  source: "solana_rpc_getTokenAccountsByOwner";
  checked_at: string;
  wallets: number;
  verified_wallets: number;
  holding_wallets: number;
  complete: boolean;
  incomplete_reason: string | null;
  slot_min: number | null;
  slot_max: number | null;
  tokens_held_raw: string | null;
  tokens_held: string | null;
  /** RATIO in [0, 1] of circulating_supply_raw. */
  held_pct_of_supply: number | null;
  supply_basis: "circulating_supply_raw" | null;
}

export interface AlphaCapTableParams {
  /** Rows to return (tier-capped). */
  limit?: number;
  /** ULTRA+: read every scored buyer's current balance from chain (`balance_now`, `exited_without_sell`, `onchain_balance_verification`). */
  verify_current_balances?: boolean;
  /** Add `scout_score` per KOL buyer plus `scout_scores_status` / `scout_scores_note`. */
  include_scout_scores?: boolean;
}

export interface AlphaCapTableSummary {
  known_alpha_wallets: number;
  known_kols: number;
  bundle_buyers: number;
  buyer_quality_score: number;
  confidence: "low" | "medium" | "high";
  signal: "positive" | "neutral" | "negative";
}

export interface AlphaCapTableResponse {
  mint: string;
  buyers: AlphaCapTableBuyer[];
  summary: AlphaCapTableSummary;
  /** v2.22.4 — trade-coverage disclosure (additive; absent on older cached responses). */
  coverage?: TradeCoverage;
  /** 2026-10, only with `include_scout_scores: true`. */
  scout_scores_status?: "ok" | "unavailable" | "timeout" | "error";
  scout_scores_note?: string;
  /** 2026-10, only with `verify_current_balances: true` (ULTRA+), after every scored buyer was read. */
  onchain_balance_verification?: {
    source: string;
    checked_at: string;
    slot_min: number;
    slot_max: number;
    verified_wallets: number;
    complete: boolean;
    verified_still_holding: number;
    verified_exited: number;
    exited_without_sell: number;
    note: string;
  };
  /** 2026-10: whether early-buyer ranks 1..20 can be trusted. `gap_overlap` = a
   * recorded ingest gap overlaps launch to the last ranked buy, so a true early
   * buyer may be missing. Absent on older responses. */
  ranks_completeness?: {
    ranks_complete: "observed_from_launch" | "gap_overlap" | "not_verified" | "no_ranks";
    rank_basis: "first_persisted_buys_at_or_above_floor";
    window: { from: string; to: string } | null;
    gaps_overlapping: number;
    open_slots: number;
    gaps_in_open_slots: number;
  };
}

export interface AlphaBuyerQualityBreakdown {
  alpha_wallet_count: number;
  kol_count: number;
  bundle_buyer_count: number;
  avg_historical_win_rate: number | null;
  bot_dominated: boolean;
  /**
   * First-20 buyers on the rolling dump-cluster list (wallets whose 5+
   * recent first-20 appearances are exclusively on tokens that peaked
   * <15 min after deploy; trailing 42d, refreshed daily). Out-of-sample:
   * 3+ such wallets predicted a sub-15-min peak 94% of the time vs 61%
   * base. Informational — does not move the score.
   */
  dump_cluster_count: number;
  /**
   * First-20 buyers with 5+ recent first-20 appearances of any kind.
   * Alone it predicts nothing; a heavily recycled cohort with
   * dump_cluster_count 0 historically leans runner.
   */
  recycled_early_buyer_count: number;
}

export interface AlphaBuyerQualityParams {
  /** PRO+: add `dump_cluster_held_now` (the dump-cluster early buyers' current holdings, read from chain). */
  include_balances?: boolean;
}

export interface AlphaBuyerQualityResponse {
  mint: string;
  /** 2026-10, only with `include_balances: true` (PRO+): the dump-cluster early buyers' CURRENT holdings; totals only when every member was read. */
  dump_cluster_held_now?: {
    cohort_size: number;
    members: number;
    held_now: BundleHeldNow | Record<string, unknown>;
    wallets: Array<{ wallet: string; balance_now: BalanceNow | null }>;
    note: string;
  };
  score: number;
  confidence: "low" | "medium" | "high";
  signal: "positive" | "neutral" | "negative";
  cached_at: string;
  /** Returned on all tiers. */
  breakdown?: AlphaBuyerQualityBreakdown;
  /** Present only when breakdown.dump_cluster_count ≥ 1 and the daily signal-performance snapshot has a bucket for it. */
  signal_stats?: {
    dump_cluster_count: {
      value: number;
      /** "k>=1" | "k>=3" | "k>=5" */
      bucket: string;
      /** "dump" | "runner" */
      outcome: string;
      hit_rate: number;
      base_rate: number;
      lift: number;
      sample_n: number;
      window_days: number;
      as_of: string;
      summary: string;
    };
  };
  note?: string;
  /** v2.22.4 — trade-coverage disclosure (additive; absent on older cached responses). */
  coverage?: TradeCoverage;
}

// ─── Token risk score (v2.13) ──────────────────────────────────────────────

export type TokenRiskBand = "safe" | "caution" | "danger";
export type TokenRiskStatus = "ok" | "warn" | "danger";

export interface TokenRiskFactor {
  /** Stable machine key (e.g. "mint_authority", "liquidity"). */
  key: string;
  /** Human-readable label for the factor. */
  label: string;
  /** Per-factor verdict. */
  status: TokenRiskStatus;
  /** Risk points this factor contributed to `risk_score`. */
  points: number;
  /** One-line explanation of the assessment. */
  detail: string;
}

/** Slot-window snipe rollup for a token (v2.20) — buys landed in slots [-1..+3]
 * around the deploy. `null` on the parent means the rollup hasn't been computed
 * yet (deploys younger than the ~10-min settle window) or the mint is outside
 * the pump.fun-pipeline write-gate — absent, not zero. */
export interface SniperFootprint {
  /** Buy count inside the snipe slot window. */
  buys: number;
  /** Distinct buyer wallets inside the window. */
  buyers: number;
  /** Total SOL spent inside the window. */
  sol: number;
  /** Share of token supply bought inside the window (%, or null when supply unknown). */
  supply_pct: number | null;
  /** How many of those buys came from wallets on the known-sniper list. */
  sniper_wallet_buys: number;
  /** False when the window fell outside our capture coverage — treat counts as unknown, not 0. */
  data_available: boolean;
  as_of: string;
}

export interface TokenRiskInputs {
  mint_authority_revoked: boolean | null;
  freeze_authority_revoked: boolean | null;
  liquidity_usd: number | null;
  liquidity_to_mc_ratio: number | null;
  transfer_fee_bps: number | null;
  is_token_2022: boolean | null;
  burn_detected: boolean | null;
  launch_cohort_sol: number | null;
  launch_cohort_size: number | null;
  deployer_bonding_rate: number | null;
  deployer_total_deployed: number | null;
  kol_signal: string | null;
  is_blacklisted: boolean | null;
  /** v2.20 — slot-window snipe rollup. Informational (does not move the score); null when not yet computed. */
  sniper_footprint?: SniperFootprint | null;
  [key: string]: unknown;
}

/** v2.21 — Deployer self-activity on their own mint: what the dev bought at
 * create, what they've sold since, and what their wallet holds RIGHT NOW
 * (live on-chain read). Returned top-level on the single-mint risk response;
 * `null` when the mint has no tracked deploy row. Informational — does not
 * move the score. */
export interface TokenRiskDev {
  /** Deployer wallet address, or `null` when unresolved. */
  wallet: string | null;
  launchpad: string | null;
  deployed_at: string | null;
  /** Create-tx dev-buy snapshot — `null` on rows predating capture or on
   * launchpads without a create-tx buy. */
  buy_sol: number | null;
  buy_tokens: number | null;
  buy_supply_pct: number | null;
  /** Tokens the dev bought on their own mint AFTER the create tx (trade
   * rollup, ~2 min lag) — catches the same-second-separate-tx dev buy the
   * create-tx snapshot reads as 0. */
  bought_tokens_after: number | null;
  sold_tokens: number | null;
  sold_sol: number | null;
  first_sell_at: string | null;
  last_sell_at: string | null;
  /** Live on-chain balance of the dev wallet for this mint — `null` when RPC
   * is unavailable right now. */
  holdings_tokens: number | null;
  /** Holdings as % of supply (pump.fun's fixed 1B denominator) — `null` for
   * other launchpads rather than a wrong number. */
  holdings_supply_pct: number | null;
  /** True when the dev wallet holds <1 token of the mint on-chain; `null`
   * when the live read failed. */
  wallet_empty: boolean | null;
  /** True when the on-chain balance sits well below the trade-derived
   * expectation — tokens left the wallet WITHOUT a swap. `null` when trade
   * coverage or rollup freshness can't support the comparison. */
  transferred_out: boolean | null;
}

/** Transparent 0–100 token rug-risk/safety score (higher = riskier). PRO/ULTRA only. */
export interface TokenRiskResponse {
  mint: string;
  /** 0–100, higher = riskier. */
  risk_score: number;
  band: TokenRiskBand;
  /** Explainable per-factor breakdown that sums into `risk_score`. */
  factors: TokenRiskFactor[];
  /** Raw signals the score was computed from. */
  inputs: TokenRiskInputs;
  score_version: string;
  as_of: string;
  /** v2.21 — deployer self-activity block (single-mint `/risk` only; absent on
   * batch items). `null` when the mint has no tracked deploy row. */
  dev?: TokenRiskDev | null;
  /** v2.22.4 — trade-coverage disclosure (single-mint `/risk` only). Its `note`
   * names the split: trade-derived sub-fields are launchpad-pipeline scoped,
   * on-chain sub-fields are unaffected by trade coverage. */
  coverage?: TradeCoverage;
  /** Deploy-row lookup status behind `dev`: ok | not_found (no deploy row) | unavailable (lookup failed — `dev` is unknown, not absent). */
  dev_status?: "ok" | "not_found" | "unavailable";
  /** Single-mint `/risk` only: present when you passed a POOL address and the answer is for its token mint. */
  resolved_from?: { address: string; kind: "pool"; dex: string; source: string };
}

/** Per-mint error entry in a batch-risk response. Untracked mints come back as
 * `"not_tracked"`; a per-mint scoring failure comes back as `"error"`;
 * `"unavailable"` = a score-critical input could not be read (retry — never a
 * partial score). None of them fails the batch. */
export interface TokenRiskBatchError {
  mint: string;
  error: "not_tracked" | "error" | "unavailable";
  code?: "risk_inputs_unavailable";
  /** Which score-critical inputs could not be read (with `error: "unavailable"`). */
  unavailable_inputs?: string[];
  retryable?: boolean;
}

/** One entry in `TokenRiskBatchResponse.tokens` — either a full risk result
 * (same shape as `alpha.risk(mint)`, plus `as_of`) or a per-mint error stub.
 * Discriminate on the presence of the `error` field. */
export type TokenRiskBatchItem = TokenRiskResponse | TokenRiskBatchError;

/** Bulk token risk scoring — up to 50 mints in one request that counts as 1
 * against quota. `tokens` preserves de-duplicated input order; `count` is the
 * number of unique mints. **PRO/ULTRA only.** */
export interface TokenRiskBatchResponse {
  tokens: TokenRiskBatchItem[];
  count: number;
  _rid?: string;
}

// ─── Token bundle cohort (v2.18) ───────────────────────────────────────────

/** How the bundle cohort was grouped: `"atomic_tx"` (every buy landed in a
 * single transaction), `"same_slot"` (buys landed in the same slot but across
 * transactions), or `"none"` (no bundle cohort detected). */
export type BundleKind = "atomic_tx" | "same_slot" | "none";

/** Bundle-cohort holdings summary for a token — returned on **every** tier. */
export interface BundleSummary {
  /** Number of wallets in the detected bundle cohort. */
  wallet_count: number;
  /** How the cohort was grouped. */
  bundle_kind: BundleKind;
  /** 0–1 share of the tokens the cohort originally bought that it still holds,
   * or `null` when unknown. */
  held_ratio: number | null;
  /** **HEADLINE** — 0–1 share of total token supply the cohort currently holds,
   * or `null` when unknown. */
  held_pct_of_supply: number | null;
  /** True when every wallet in the cohort has fully sold out. */
  fully_exited: boolean;
  /** Total SOL the cohort spent buying. */
  buy_volume: number;
  /** Total tokens the cohort currently holds. */
  tokens_held: number;
}

/** One wallet in the bundle cohort. **PRO** returns the top-10 with flags only;
 * **ULTRA** adds identity (`kol_name`, `win_rate`, `bot_confidence`) and the
 * per-wallet `tokens_held` balance (all marked optional / ULTRA-only below). */
export interface BundleWallet {
  rank: number;
  wallet: string;
  /** 0–1 share of this wallet's bought tokens still held, or `null`. */
  held_ratio: number | null;
  has_sold: boolean;
  /** True when this wallet bought in the atomic bundle transaction. */
  atomic: boolean;
  is_kol: boolean;
  /** ULTRA-only — KOL display name when this wallet is a known KOL. */
  kol_name?: string | null;
  /** ULTRA-only — the wallet's historical win rate (0–1). */
  win_rate?: number | null;
  /** ULTRA-only — 0–1 bot-likelihood from the alpha classifier. */
  bot_confidence?: string | null;
  /** ULTRA-only — tokens this wallet currently holds. */
  tokens_held?: number | null;
  /** 2026-10, only with `include_balances: true`: current balance of the mint; null when the cohort read failed. */
  balance_now?: BalanceNow | null;
}

export interface TokenBundleParams {
  /** PRO+: add `held_now` + per-wallet `balance_now` from current chain balances. */
  include_balances?: boolean;
}

/** Bundle-cohort holdings for a token — the wallets that bought together (one
 * atomic transaction or the same slot) and how much of supply they still hold.
 * **Tier-gated:** BASIC/TRADER receive the `bundle` summary block only with
 * `wallets: []`; PRO adds the top-10 cohort wallets (flags only); ULTRA returns
 * the full cohort enriched with KOL identity, win rate, bot confidence, and
 * per-wallet token balances. */
export interface TokenBundleResponse {
  mint: string;
  bundle: BundleSummary;
  /** 2026-10, only with `include_balances: true` (PRO+): balance-based held figures; totals only when complete. */
  held_now?: BundleHeldNow;
  wallets: BundleWallet[];
  /** v2.22.4 — trade-coverage disclosure (additive; absent on older cached responses). */
  coverage?: TradeCoverage;
}

/** Window shared by `bundles()` / `bundleShare()`. */
export type BundleWindow = "1h" | "6h" | "24h";

export interface TokenBundlesParams {
  /** Default `"24h"`. */
  window?: BundleWindow;
  /** Minimum distinct buyers in one slot to count as a cluster (3–20, default 3). */
  min_wallets?: number;
  /** 1–100, default 50. */
  limit?: number;
  /** Add `held_now` (current chain balances) to the 3 most recent clusters. */
  include_balances?: boolean;
}

/** What a followed cluster's wallets have SOLD since the cluster (bundle-watch sell ledger). */
export interface TokenBundleClusterExit {
  cluster_id: number;
  followed_until: string;
  wallets_tracked: number;
  wallets_sold: number;
  /** Sold >= 99 % of their cluster buy. */
  wallets_exited: number;
  bought_tokens: number;
  sold_tokens: number;
  /** Sum over wallets of min(sold, bought in the cluster) / bought in the cluster, 0..1. */
  sold_pct: number | null;
  realized_sol: number;
  last_sell_at: string | null;
}

/** One slot where >= `min_wallets` distinct wallets bought the token. Evidence, not a verdict. */
export interface TokenBundleCluster {
  slot: number;
  at: string;
  minutes_after_launch: number | null;
  /** `launch` = within 5 minutes of `launch_at`. */
  phase: "launch" | "later" | "unknown";
  wallet_count: number;
  /** Buyers with no earlier buy of this token. */
  new_wallets: number;
  /** Transactions carrying 3+ of the buyers (definitively coordinated). */
  atomic_txs: number;
  sol_volume: number | null;
  token_volume: number | null;
  /** At most 50. */
  wallets: string[];
  /** Only with `include_balances: true`, on the 3 most recent clusters. */
  held_now?: BundleHeldNow;
  /** null = not followed (only announced clusters are followed, 7 days, first 50 wallets). */
  exit?: TokenBundleClusterExit | null;
}

/** `GET /tokens/{mint}/bundles` — every coordinated buy cluster in the window, launch AND later (PRO+). */
export interface TokenBundlesResponse {
  mint: string;
  window: string;
  min_wallets: number;
  launch_at: string | null;
  summary: {
    cluster_count: number;
    launch_clusters: number;
    later_clusters: number;
    latest_cluster_at: string | null;
    largest_cluster_wallets: number;
    /** Window baseline (null when no cluster was found). On busy tokens unrelated buyers share slots. */
    baseline: Record<string, unknown> | null;
  };
  clusters: TokenBundleCluster[];
  /** Only with `include_balances: true`. */
  held_now_clusters?: number;
  /** Whether the exit ledger could be read; clusters are served either way (`exit` null when not ok). */
  exit_tracking?: "ok" | "unavailable" | "error";
  exit_note?: string;
  note?: string;
  _rid?: string;
}

export interface TokenBundleShareParams {
  /** Which later clusters to include (the launch bundle is always included). Default `"24h"`. */
  window?: BundleWindow;
  /** 3–20, default 3. */
  min_wallets?: number;
}

/** `GET /tokens/{mint}/bundle-share` — ONE figure: share of supply held now by every bundle wallet (PRO+, cached 30 s per token). */
export interface TokenBundleShareResponse {
  mint: string;
  window: string;
  min_wallets: number;
  /** RATIO in [0, 1]. Null unless every wallet was read (see `held_now.incomplete_reason`), never a partial sum. */
  bundled_pct_of_supply_now: number | null;
  /** `launch_cohort_only` = the cluster function was not available; only the launch bundle is counted. */
  scope: "launch_and_clusters" | "launch_cohort_only";
  clusters_status: "ok" | "unavailable" | "timeout" | "error";
  wallets: {
    total: number;
    launch_cohort_wallets: number;
    cluster_wallets: number;
    overlap: number;
    clusters_counted: number;
    verified: number;
    holding: number;
    max: number;
  };
  held_now: BundleHeldNow;
  as_of: string;
  note?: string;
  _rid?: string;
  /** Names what bundled_pct_of_supply_now measures: the broad same-slot / same-block heuristic. */
  bundled_pct_basis?: "same_slot_heuristic" | "same_block_heuristic";
  /** RATIO in [0, 1]: the STRICT measure, a proven lower bound (launch bundle + same-transaction buyers). */
  strict_bundle_pct_of_supply_now?: number | null;
  strict_bundle?: StrictBundle;
  /** True only when every cluster in the window was read. */
  clusters_complete?: boolean;
  /** Most clusters read per request (200) on the older read; null when wallet_set.source is token_bundle_wallet_set. */
  clusters_limit?: number | null;
  wallet_set?: BundleWalletSet;
  /** `per_wallet`, `census` (one holders census at one slot) or `none` (wallet set incomplete, nothing read). */
  balance_method?: "per_wallet" | "census" | "none";
}

/** Filters for the `token:bundles` WS channel (all optional, AND-combined; invalid values reject the channel). */
export interface TokenBundlesFilters {
  /** Only these mints (at most 250). */
  mints?: string[];
  /** Minimum distinct buyers in the cluster (3-50, count at detection). */
  min_wallets?: number;
  /** Minimum buyers new to the token (3-50). */
  min_new_wallets?: number;
  /** `launch` = within 5 minutes of the token's first sighting. */
  phases?: Array<"launch" | "later" | "unknown">;
  /** Only clusters where one transaction carried 3+ of the buyers. */
  atomic_only?: boolean;
  /** Only these event types (default both). */
  bundle_events?: Array<"token:bundle_cluster" | "token:bundle_exit">;
}

/**
 * `token:bundle_cluster` on WS `token:bundles` (PRO+): one NEW coordinated buy
 * cluster on a Solana token, launch or later: one slot where >= 3 wallets
 * bought and >= 3 of them had never bought the token before. Only stored buys
 * count (0.05 SOL / $3.50 persistence floor). Announced once; evidence, not a
 * verdict. For the share of supply these wallets hold now call `alpha.bundleShare()`.
 */
export interface TokenBundleClusterEvent {
  /** bundle_cluster_events row id (dedupe key). */
  id: number;
  chain: "solana";
  mint: string;
  slot: number;
  /** First buy of the cluster (ISO). */
  at: string;
  minutes_after_launch: number | null;
  phase: "launch" | "later" | "unknown";
  launch_at: string | null;
  wallet_count: number;
  new_wallets: number;
  /** Transactions carrying 3+ of the buyers. */
  atomic_txs: number;
  sol_volume: number | null;
  token_volume: number | null;
  /** Up to 50 buyer wallets. */
  wallets: string[];
  /** When bundle-watch detected it (ISO). */
  detected_at: string;
}

/**
 * `token:bundle_exit` on WS `token:bundles` (PRO+): an announced cluster's
 * wallets have sold `threshold_pct` (25 / 50 / 90 / 100) % of what they bought
 * IN the cluster, each threshold once. Only sells by the bundle wallets
 * themselves, followed for 7 days after detection; first 50 wallets.
 */
export interface TokenBundleExitEvent extends Omit<TokenBundleClusterEvent, "sol_volume" | "token_volume" | "wallets"> {
  cluster_id: number;
  cluster_detected_at: string | null;
  threshold_pct: 25 | 50 | 90 | 100;
  wallets_tracked: number;
  wallets_sold: number;
  /** Wallets that sold at least 99 % of their cluster buy. */
  wallets_exited: number;
  bought_tokens: number;
  sold_tokens: number;
  /** sum over wallets of min(sold, bought) / bought, 0..1. */
  sold_pct: number | null;
  realized_sol: number;
  last_sell_at: string | null;
  recent_sells: Array<{ wallet: string; tx_signature: string; tokens: number | null; sol: number | null; at: string }>;
}

// ── Position watch: WS `position:warnings` (PRO+, both chains, live since 2026-12-09) ──

/**
 * Warning kinds on `position:warnings`.
 * Emitted today: `bundle_exit`, `kol_sell`, `unlock_available`.
 * NOT YET EMITTED (built, server flags off; typed so clients compile against
 * them ahead of activation, ULTRA+ when they ship): `liquidity_removed`,
 * `dev_sell`. Handle an unknown `type` gracefully: more kinds can be added.
 */
export type PositionWarningType =
  | "bundle_exit"
  | "kol_sell"
  | "unlock_available"
  /** NOT YET EMITTED (server flag off). ULTRA+ when activated. */
  | "liquidity_removed"
  /** NOT YET EMITTED (server flag off). ULTRA+ when activated. */
  | "dev_sell";

/** Subscribe filters for `position:warnings`: at least one list is REQUIRED; both count toward ONE union per connection (PRO 25 / ULTRA 100 / BUSINESS 250 tokens). */
export interface PositionWarningsFilters {
  /** Solana mints. */
  mints?: string[];
  /** Robinhood Chain token addresses (lowercased by the server). */
  addresses?: string[];
}

/** bundle_exit: the token's bundle cluster sold 25 / 50 / 90 / 100 % of its cluster buy. Severity high at 90 % or more, medium at 50 %, else low. */
export interface PositionWarningBundleExitDetail {
  cluster_id: number | null;
  threshold_pct: number | null;
  /** A FRACTION 0..1 (not a percentage). */
  sold_fraction: number | null;
  wallet_count: number | null;
}

/** kol_sell (Solana): a tracked KOL sold the token. Severity medium. */
export interface PositionWarningKolSellSolanaDetail {
  wallet: string | null;
  kol_name: string | null;
  sol_amount: number | null;
  tx_signature: string | null;
}

/** kol_sell (Robinhood Chain): a tracked KOL sold the token. Severity medium. */
export interface PositionWarningKolSellRhcDetail {
  wallet: string | null;
  eth_amount: number | null;
  tx_hash: string | null;
  log_index: number | null;
}

/** unlock_available (Solana): a lock / vesting tranche became claimable per its schedule (NOT claimed). Severity medium. */
export interface PositionWarningUnlockSolanaDetail {
  lock_account: string | null;
  program: string | null;
  unlock_at: string | null;
  /** Base units, decimal string. */
  amount_raw: string | null;
  locked_amount_raw: string | null;
  decimals: number | null;
}

/** unlock_available (Robinhood Chain): claimable per the schedule, NOT claimed. Severity medium. */
export interface PositionWarningUnlockRhcDetail {
  lock_id: string | null;
  family: string | null;
  unlock_at: string | null;
  /** Base units, decimal string. */
  amount_raw: string | null;
  subject: string | null;
}

/**
 * liquidity_removed: NOT YET EMITTED (server flag off). A material removal
 * (at least 25 % of the pool's reserves or ACTIVE liquidity) from a proven
 * pool. Severity high at 75 % or more, medium at 50 %, else low. The field set
 * differs per chain; every field may be null.
 */
export interface PositionWarningLiquidityRemovedDetail {
  dex: string | null;
  pool: string | null;
  provider: string | null;
  /** Share of the pool removed, 0..1. */
  share_removed: number | null;
  share_basis: "reserves" | "active_liquidity";
  // Robinhood Chain
  liquidity_delta?: string | null;
  block_number?: number | null;
  tx_hash?: string | null;
  log_index?: number | null;
  // Solana
  token_amount_raw?: string | null;
  token_share_removed?: number | null;
  quote_mint?: string | null;
  quote_amount_raw?: string | null;
  instruction?: string | null;
  signature?: string | null;
  slot?: number | null;
  // Solana concentrated pools (share_basis "active_liquidity")
  share_source?: "pool_event" | "post_tx_pool_state" | null;
  tick_current?: number | null;
  active_liquidity_removed_raw?: string | null;
  active_liquidity_before_raw?: string | null;
}

/**
 * dev_sell: NOT YET EMITTED (server flag off). The token's proven developer
 * wallet sold it. Severity high at 5 % of supply or more, medium at 1 %, else
 * low; medium when the supply share is unknown. Robinhood Chain: decimals, ui
 * amount and supply share are null.
 */
export interface PositionWarningDevSellDetail {
  deployer_wallet: string | null;
  signature: string | null;
  slot: number | null;
  /** Base units, decimal string. */
  token_amount_raw: string | null;
  token_decimals: number | null;
  token_amount: number | null;
  quote_amount: number | null;
  quote_mint: string | null;
  venue: string | null;
  /** Percent units (5 = 5 %); null = unknown. */
  supply_pct: number | null;
}

/** `data` of a `position:warning` frame on `position:warnings`. */
export interface PositionWarningEvent {
  /** Stable `pw1:<source event type>:<source frame id>`, the same on a recovered source event. Dedupe on it. */
  id: string;
  type: PositionWarningType;
  chain: "solana" | "robinhood";
  /** Solana mint, or lowercased Robinhood Chain address. */
  token: string;
  severity: "high" | "medium" | "low";
  observed_at: string | null;
  source: { channel: string; event: string; id: string };
  detail:
    | PositionWarningBundleExitDetail
    | PositionWarningKolSellSolanaDetail
    | PositionWarningKolSellRhcDetail
    | PositionWarningUnlockSolanaDetail
    | PositionWarningUnlockRhcDetail
    | PositionWarningLiquidityRemovedDetail
    | PositionWarningDevSellDetail;
}

/** `data` of the `position:status` frame sent after each subscribe on `position:warnings`. */
export interface PositionStatusEvent {
  version: number;
  watching: { mints: number; addresses: number };
  cap_per_connection: number;
  sources: Array<{
    event: string;
    type: PositionWarningType;
    chain: "solana" | "robinhood";
    source_channel: string;
    /** false = your tier does not receive this source. */
    delivered: boolean;
    last_source_event_at: string | null;
    /** "not_in_v1" today (no warning replay). */
    replay: string;
    durable_history: string | null;
  }>;
  gap_note?: string;
}

/** One DEX pool a token trades in. `is_active` distinguishes live pools from
 * parked/drained ones; `liquidity_usd`/`last_price_sol`/`last_swap_at` are null
 * when the pool has no recent on-chain activity. */
export interface TokenPool {
  pool_address: string;
  dex: string;
  quote_mint: string;
  liquidity_usd: number | null;
  last_price_sol: number | null;
  last_swap_at: string | null;
  amm_id: string | null;
  is_active: boolean;
}

export interface TokenPoolsSummary {
  pool_count: number;
  active_pool_count: number;
  dex_count: number;
  dexes: string[];
  total_liquidity_usd: number | null;
  primary_pool: string | null;
  primary_dex: string | null;
  /** Share of total liquidity held by the single largest pool (0–100). */
  top_pool_share_pct: number | null;
}

/** Per-venue liquidity map — every DEX pool a token trades in, live vs parked,
 * plus fragmentation (`dex_count`) and top-pool concentration. */
export interface TokenPoolsResponse {
  mint: string;
  pools: TokenPool[];
  summary: TokenPoolsSummary;
}

/** Wallet-intelligence label on a live holder (`GET /tokens/{mint}/holders`).
 * Labels come from MadeOnSol's swap-ledger data — an empty `labels[]` means
 * "unknown to us", NOT "verified clean". */
export type TokenHolderLabel =
  | "deployer"
  | "kol"
  | "early_buyer"
  | "buyer"
  | "bundle"
  | "bot"
  | "dump_cluster"
  // only with include_wallet_flags: true
  | "sniper"
  | "bundler_wallet"
  | "dumper"
  | "alpha_tracked";

/** Per label: `evaluated: false` means insufficient evidence, NOT a verified negative. */
export type WalletFlagLabelCoverage = Record<string, { evaluated: boolean; reason?: string }>;

/** Per-holder flags, only with `include_wallet_flags: true`. Null when the flag sources were unavailable. */
export interface TokenHolderWalletFlags {
  is_sniper: boolean;
  is_bundler: boolean;
  is_dumper: boolean;
  is_kol: boolean;
  is_alpha_tracked: boolean;
  is_bot_high_confidence: boolean;
  label_coverage: WalletFlagLabelCoverage;
}

/** Top-level flag status, only with `include_wallet_flags: true`. */
export interface WalletFlagsMeta {
  status: "available" | "partial" | "unavailable";
  rule_version?: string;
  note?: string;
  [key: string]: unknown;
}

export interface TokenHoldersParams {
  /** Opt in to per-holder `wallet_flags` + `wallet_flags_meta` (PRO+, tier-disclosed rows only). */
  include_wallet_flags?: boolean;
}

/** Why an owner was excluded from the circulating denominator and listed in
 * `excluded[]`: `pool` = vault authority of a known pool (`dex` + `pool_address`
 * set); `bonding_curve` = pump.fun / LaunchLab curve; `burn` = incinerator /
 * system program; `program_account` = an off-curve owner we could not attribute
 * to a known pool (vault, escrow, staking, unknown pool). */
export type TokenHolderExcludedReason = "pool" | "bonding_curve" | "burn" | "program_account";

/** How the holder set was read. `getProgramAccounts_census` = full mint-scoped
 * census (exact `holder_count`, ranks 1–100 retained). `getTokenLargestAccounts`
 * = the top-20 fallback used only when the provider refuses the census for a
 * mega-cap mint (`holder_count: null`, `source.census_fallback_reason` set). */
export type TokenHoldersMethod = "getProgramAccounts_census" | "getTokenLargestAccounts";

/** One disclosed holder — token accounts merged per owner wallet. */
export interface TokenHolder {
  /** 1-based rank by balance among non-excluded owners. */
  rank: number;
  /** Owner wallet (owner of the token account(s)). */
  owner: string;
  /** Every non-zero token account of this owner for the mint. */
  token_accounts: string[];
  /** Raw u64 balance as a decimal STRING — never a float. Use BigInt(). */
  amount_raw: string;
  /** UI amount (`amount_raw / 10^decimals`); null when decimals are unknown. */
  amount: number | null;
  /** Share of TOTAL supply, 0–100. */
  pct_of_supply: number | null;
  /** Share of circulating supply (total minus pools/curves/burns), 0–100. */
  pct_of_circulating: number | null;
  /** MadeOnSol labels. Empty = unknown to us, not verified clean. */
  labels: TokenHolderLabel[];
  kol_name: string | null;
  /** This owner's rank in the token's early-buyer cohort, if any. */
  early_buyer_rank: number | null;
  /** Alpha-wallet classifier enum (`"none"`/`"low"`/`"medium"`/`"high"`), not a number. */
  bot_confidence: string | null;
  historical_win_rate: number | null;
  /** Only with `include_wallet_flags: true`; null when the flag sources were unavailable. */
  wallet_flags?: TokenHolderWalletFlags | null;
}

/** An owner excluded from the circulating denominator (pool / bonding curve /
 * burn / unattributed program account), NAMED where possible. */
export interface TokenHoldersExcluded {
  owner: string;
  token_accounts: string[];
  /** Raw u64 balance as a decimal STRING — never a float. */
  amount_raw: string;
  /** Share of TOTAL supply, 0–100. */
  pct_of_supply: number | null;
  reason: TokenHolderExcludedReason;
  /** pumpfun | pumpswap | raydium | launchlab | meteora | orca | jupiter — when named. */
  dex: string | null;
  pool_address: string | null;
}

/** Concentration over the FULL owner set — tier only governs how many ranks are
 * disclosed in `holders[]`; these numbers are identical on PRO/ULTRA/BUSINESS.
 * All `*_share` / `*_pct` values are 0–100 (or null when the denominator is
 * unknown). */
export interface TokenHoldersConcentration {
  /** Exact distinct non-zero owners minus excluded pools/curves/burns, at `slot`
   * (census). null ONLY when the provider refused the census (see
   * `source.census_fallback_reason`) — never estimated from trades. */
  holder_count: number | null;
  holder_count_source: "census" | null;
  token_accounts_nonzero: number | null;
  /** Total supply, raw u64 as a string. */
  supply_raw: string | null;
  /** Supply minus excluded owners, raw u64 as a string. */
  circulating_raw: string | null;
  decimals: number | null;
  /** Shares of CIRCULATING supply held by ranks 1 / 1–10 / 1–20. */
  top1_share: number | null;
  top10_share: number | null;
  top20_share: number | null;
  /** Census only — null on the top-20 fallback. */
  top50_share: number | null;
  /** Census only — null on the top-20 fallback. */
  top100_share: number | null;
  /** Share of TOTAL supply in excluded owners (= pool_pct + burned_pct + program_pct). */
  pool_and_program_pct: number | null;
  /** Share of total supply in NAMED pools + bonding curves. */
  pool_pct: number | null;
  /** Share of total supply at burn addresses. */
  burned_pct: number | null;
  /** Share of total supply held by off-curve owners we could not attribute. */
  program_pct: number | null;
  /** Shares of circulating supply held by labelled cohorts. */
  deployer_pct: number | null;
  kol_pct: number | null;
  early_buyer_pct: number | null;
  bundle_pct: number | null;
  bot_pct: number | null;
  dump_cluster_pct: number | null;
  distinct_owners_in_top20: number;
  /** How many ranked owners the scan retained (≤100 census, ≤20 fallback). */
  ranked_owners_available: number;
}

export interface TokenHoldersDeployer {
  wallet: string;
  tier: string;
  bonding_rate: number | null;
}

export interface TokenHoldersSource {
  method: TokenHoldersMethod;
  /** SPL Token or Token-2022 program id the mint lives under (pump.fun = Token-2022). */
  token_program: string | null;
  /** Ranks retained by the scan: 100 (census) or 20 (fallback). */
  rpc_cap: number;
  commitment: string;
  scan_ms: number;
  /** Set when the census was refused and the top-20 fallback was served. */
  census_fallback_reason: string | null;
  note: string;
}

/** `GET /tokens/{mint}/holders` — live holder census + concentration for a
 * Solana mint, read from the ledger at `confirmed` (who holds NOW, as opposed
 * to `capTable`, which is who bought first). */
export interface TokenHoldersResponse {
  mint: string;
  /** Ledger slot the holder set was read at. */
  slot: number;
  as_of: string;
  /** Disclosed ranks: PRO 1–10, ULTRA 1–50, BUSINESS 1–100 (≤20 on the fallback). */
  holders: TokenHolder[];
  count: number;
  /** Rank cap for your tier: 10 PRO, 50 ULTRA, 100 BUSINESS. */
  disclosed: number;
  /** Pools / bonding curves / burns / unattributed program accounts — excluded
   * from the circulating denominator, named where possible. */
  excluded: TokenHoldersExcluded[];
  concentration: TokenHoldersConcentration;
  deployer: TokenHoldersDeployer | null;
  source: TokenHoldersSource;
  /** Only with `include_wallet_flags: true`. */
  wallet_flags_meta?: WalletFlagsMeta;
  data_contract?: DataContract;
  /** Present only when your tier withheld rows the next tier would disclose. */
  upgrade_hint?: UpgradeHint;
  /** `source=index` answers only: why `excluded` is empty (the index does not publish excluded owners). */
  excluded_reason?: string;
}

/* ── Token locks & vesting (Streamflow / Jupiter Lock / Bonfida) — GET /tokens/{mint}/locks, /tokens/locks, /tokens/unlocks ── */

/** Locker program a contract lives under. LP locks are NOT covered (token / vesting locks only). */
export type TokenLockProgram = "streamflow" | "jupiter_lock" | "bonfida_vesting" | "smithii_vesting" | "sablier_lockup";
/** sablier_lockup stream-NFT holder proof: current = recipient proven by the latest read; lost_proof = recipient unknown, last_proven_holder is evidence; never_proven; burned = stream NFT burned, no recipient; anomaly = fail closed. */
export type TokenLockHolderStatus = "current" | "lost_proof" | "never_proven" | "burned" | "anomaly";
/** `lock` = whole amount released at one date; `vesting` = cliff and/or periodic release. */
export type TokenLockKind = "lock" | "vesting";
/** Contract status, derived at request time from the on-chain schedule + withdrawn/cancelled state. */
export type TokenLockStatus = "active" | "completed" | "cancelled" | "closed";
/** Kind of unlock event: `cliff`, periodic `period`, the `final` release, or a Bonfida `tranche`. */
export type TokenUnlockEventKind = "cliff" | "period" | "final" | "tranche";

/** Mint facts joined to a lock row / unlock event. All null when unknown (`facts_resolved`). */
export interface TokenLockToken {
  symbol: string | null;
  name: string | null;
  decimals: number | null;
  price_usd: number | null;
  market_cap_usd: number | null;
}

/** The next unlock event of a single contract. `amount_raw` is a base-unit STRING. */
export interface TokenLockNextUnlock {
  at: string;
  kind: TokenUnlockEventKind;
  amount_raw: string;
  amount: number | null;
  amount_usd: number | null;
}

/**
 * One on-chain lock / vesting contract with a LIVE-derived view (computed at
 * request time). `*_raw` = base units as decimal STRINGS — never floats; the
 * ui (`amount`, `locked`, …), `*_usd` and `*_pct_of_supply` fields are null when
 * decimals / price are unknown.
 */
/**
 * Who runs the lock contract, and how sure the server is (server 2026-10-02).
 * `verified` = a known provider deployment (Streamflow / Jupiter Lock / Bonfida,
 * identified by program id); `compatible` = only the instruction/event shape
 * matches a known provider (`compatible_with`), the operator is NOT identified;
 * `unverified` = unknown program. `id` / `website_url` are null unless verified.
 * `lock_url` is a per-lock page on the provider site, set ONLY where its
 * format is proven — for the Solana providers it is always null (never guessed).
 */
export interface TokenLockProvider {
  id: string | null;
  name: string | null;
  identity: "verified" | "compatible" | "unverified";
  compatible_with: string | null;
  website_url: string | null;
  lock_url: string | null;
}

/** Independent on-chain evidence on Solana Explorer (server 2026-10-02). */
export interface TokenLockExplorer {
  lock_account_url: string | null;
  creation_tx_url: string | null;
}

/** One Bonfida vesting tranche (`TokenLock.schedule`). */
export interface TokenLockTranche {
  release_at: string | null;
  /** Base units as a decimal string. */
  amount_raw: string;
}

export interface TokenLock {
  /** The contract account (Streamflow stream / Jupiter VestingEscrow / Bonfida vesting account). */
  lock_account: string;
  program: TokenLockProgram;
  /** Server 2026-10-02 — who runs the locker and how sure we are; see {@link TokenLockProvider}. Absent on older servers. */
  provider?: TokenLockProvider;
  /** Server 2026-10-02 — Solana Explorer links for the lock account and the creation tx. */
  explorer?: TokenLockExplorer;
  kind: TokenLockKind;
  status: TokenLockStatus;
  mint: string;
  /** Creator / locker. Bonfida has none on-chain. */
  sender: string | null;
  /** sablier_lockup: the CURRENT proven stream-NFT holder only, null otherwise (see holder_status). smithii_vesting: null for merkle receivers. */
  recipient: string | null;
  /** Server 2026-10-03 — sablier_lockup only (null for other programs); absent on older servers. */
  holder_status?: TokenLockHolderStatus | null;
  /** Server 2026-10-03 — sablier_lockup only: last holder a read proved (provenance, NOT the recipient unless holder_status is current). */
  last_proven_holder?: string | null;
  /** Server 2026-10-03 — sablier_lockup only: slot of the read that last proved last_proven_holder. */
  holder_proven_at_slot?: number | null;
  name: string | null;
  /** Deposited amount. */
  amount_raw: string;
  amount: number | null;
  amount_usd: number | null;
  /** Server 2026-10-02 — the token price behind every `*_usd` field (null when unknown, stale or phantom). */
  price_usd?: number | null;
  /** % of CURRENT supply; null when unknown or above 100.5 (supply changed since the deposit). */
  amount_pct_of_supply: number | null;
  /** Still locked right now (amount − unlocked-so-far); "0" unless active. */
  locked_raw: string;
  locked: number | null;
  locked_usd: number | null;
  locked_pct_of_supply: number | null;
  unlocked_raw: string;
  unlocked: number | null;
  /** Claimed so far; null when the program does not expose it (withdrawn_tracked false: smithii_vesting). */
  withdrawn_raw: string | null;
  withdrawn: number | null;
  /** Server 2026-10-03 — false = withdrawn / claimable are unknown (null), not zero. Absent on older servers (= tracked). */
  withdrawn_tracked?: boolean;
  /** Unlocked but not yet withdrawn; null when withdrawn is not tracked. */
  claimable_raw: string | null;
  claimable: number | null;
  start_at: string | null;
  cliff_at: string | null;
  /** Fully unlocked at; null = perpetual / no schedule. */
  end_at: string | null;
  /** Server 2026-10-02 — seconds until fully unlocked (>= 0); 0 once completed; null when perpetual or cancelled / closed. */
  seconds_until_end?: number | null;
  /** Server 2026-10-02 — seconds until `next_unlock.at` (>= 0); null without a next unlock. */
  seconds_until_next_unlock?: number | null;
  period_seconds: number | null;
  /** period < 1h (per-second stream, e.g. Streamflow payroll). */
  continuous: boolean;
  amount_per_period_raw: string | null;
  amount_per_period: number | null;
  cliff_amount_raw: string | null;
  cliff_amount: number | null;
  perpetual: boolean;
  next_unlock: TokenLockNextUnlock | null;
  /** Bonfida vesting only: the tranche list (absent on other programs). */
  schedule?: TokenLockTranche[];
  /** The locker can cancel — funds are locked against the RECIPIENT, not the locker (a weaker promise). */
  cancelable_by_sender: boolean | null;
  cancelable_by_recipient: boolean | null;
  transferable: boolean | null;
  can_topup: boolean | null;
  cancelled_at: string | null;
  created_at: string | null;
  /** Backfilled row with no on-chain creation time (Jupiter Lock). */
  created_at_estimated: boolean;
  tx_signature: string | null;
}

/** A lock row on the cross-token feed — the contract plus its mint's facts. */
export interface TokenLockFeedEntry extends TokenLock {
  token: TokenLockToken;
}

/** Rollup over ALL contracts on a mint (the `status` / `program` filters only narrow `locks[]`). */
export interface TokenLocksSummary {
  /** Exact count of contracts on the mint. */
  lock_count: number;
  /** false when the mint holds more than 5000 contracts — totals then cover the newest 5000 (`rows_considered`). */
  complete: boolean;
  rows_considered: number;
  active_count: number;
  by_program: Record<string, number>;
  by_kind: Record<string, number>;
  distinct_lockers: number;
  locked_raw: string;
  locked: number | null;
  locked_usd: number | null;
  locked_pct_of_supply: number | null;
  deposited_raw: string;
  deposited: number | null;
  deposited_usd: number | null;
  /** Forward unlock schedule — everything releasing in the next 7 / 30 days. */
  unlocking_7d_raw: string;
  unlocking_7d: number | null;
  unlocking_7d_usd: number | null;
  unlocking_7d_pct_of_supply: number | null;
  unlocking_30d_raw: string;
  unlocking_30d: number | null;
  unlocking_30d_usd: number | null;
  unlocking_30d_pct_of_supply: number | null;
  /** Nearest next unlock across all active contracts. */
  next_unlock: (TokenLockNextUnlock & { lock_account: string }) | null;
  /** Active contracts the sender can still cancel (pull the funds back). */
  active_cancelable_by_sender: number;
}

/** Query params for GET /tokens/{mint}/locks. */
export interface TokenLocksParams {
  /** Filter the list (the summary always covers all rows). */
  status?: TokenLockStatus;
  program?: TokenLockProgram;
  /** 1–500, default 200. */
  limit?: number;
}

/**
 * GET /tokens/{mint}/locks — every on-chain lock / vesting contract on a mint
 * (Streamflow, Jupiter Lock, Bonfida vesting) with a live-derived view + summary.
 * **LP locks are NOT included** (token / vesting locks only). PRO+, keyed only.
 */
export interface TokenLocksResponse {
  mint: string;
  token: TokenLockToken & { supply: number | null; facts_resolved: boolean };
  summary: TokenLocksSummary;
  locks: TokenLock[];
  meta?: Record<string, unknown>;
}

/** Query params for GET /tokens/locks (cross-token feed of NEW contracts). */
export interface TokenLocksFeedParams {
  /** ISO date-time — only contracts created after this instant (use `pagination.next_since`). */
  since?: string;
  /** ISO date-time — page back: only contracts created before this instant (`pagination.next_before`). Legacy and strict: skips same-timestamp siblings — prefer `cursor`. */
  before?: string;
  /** Opaque `pagination.next_cursor` from the previous page: strict (created_at, id) keyset, no repeats, no skips. Not combinable with `before`. */
  cursor?: string;
  mint?: string;
  sender?: string;
  recipient?: string;
  program?: TokenLockProgram;
  kind?: TokenLockKind;
  status?: TokenLockStatus;
  /** Deposited amount in USD ≥ (needs a known price; post-filter). */
  min_usd?: number;
  /** 0–100 (post-filter). */
  min_pct_of_supply?: number;
  /** Include backfilled Jupiter Lock rows that have no on-chain creation time (default: excluded). */
  include_estimated?: boolean;
  /** 1–100, default 50. */
  limit?: number;
}

/** Cursor pagination on the ISO-timestamp feeds. */
export interface TokenFeedPagination {
  limit: number;
  count: number;
  has_more: boolean;
  /** Pass as `since` to fetch only what is newer. */
  next_since: string | null;
  /** Pass as `before` to page back. */
  next_before: string | null;
  /** Locks feed — pass as `cursor` to page back without skipping same-timestamp rows; null = end. */
  next_cursor?: string | null;
  /** Present when a post-filter (min_usd / min_pct_of_supply / status) was scanned. */
  post_filtered?: boolean;
  scanned?: number;
  scan_truncated?: boolean;
  scan_budget?: number;
}

/** WebSocket pointer returned by the feed endpoints — the same rows are pushed live on `channel`. */
export interface TokenFeedStreamPointer {
  channel: string;
  url: string;
  token_endpoint?: string;
  subscribe?: { type: "subscribe"; channels: string[] };
  note?: string;
}

/** GET /tokens/locks — newest lock / vesting contracts across all mints. PRO+, keyed only. */
export interface TokenLocksFeedResponse {
  locks: TokenLockFeedEntry[];
  pagination: TokenFeedPagination;
  /** "mint_facts:<table>" when a per-mint enrichment read failed; those rows' usd/ui/pct are null (unknown) and min_usd / min_pct_of_supply could not be applied to them. */
  degraded_fields?: string[];
  /** Pointer to the `token:locks` WS channel (event `token:lock`). */
  stream: TokenFeedStreamPointer;
  meta?: Record<string, unknown>;
}

/** Look-ahead window for GET /tokens/unlocks. */
export type TokenUnlocksWithin = "1h" | "6h" | "24h" | "3d" | "7d" | "14d" | "30d" | "90d";

/** Query params for GET /tokens/unlocks. */
export interface TokenUnlocksParams {
  /** Default "7d". */
  within?: TokenUnlocksWithin;
  mint?: string;
  program?: TokenLockProgram;
  kind?: TokenLockKind;
  /** Next-event amount in USD ≥ (needs a known price). */
  min_usd?: number;
  /** 0–100. */
  min_pct_of_supply?: number;
  /** Default "soonest". */
  sort?: "soonest" | "largest_usd" | "largest_pct";
  /** 1–200, default 50. */
  limit?: number;
}

/**
 * One upcoming unlock — the NEXT event of an active contract inside the window,
 * plus that contract's total release over the whole window (`window_amount_*`).
 */
export interface TokenUnlockEvent {
  unlock_at: string;
  in_seconds: number;
  event: TokenUnlockEventKind;
  amount_raw: string;
  amount: number | null;
  amount_usd: number | null;
  amount_pct_of_supply: number | null;
  window_amount_raw: string;
  window_amount: number | null;
  window_amount_usd: number | null;
  window_amount_pct_of_supply: number | null;
  mint: string;
  token: TokenLockToken;
  /** The contract this event belongs to (a subset of the {@link TokenLock} row). */
  lock: Pick<TokenLock,
    | "lock_account" | "program" | "kind" | "name" | "sender" | "recipient"
    | "amount_raw" | "amount" | "amount_usd" | "locked_raw" | "locked" | "locked_usd"
    | "cliff_at" | "end_at" | "period_seconds" | "continuous" | "cancelable_by_sender">;
}

/** GET /tokens/unlocks — upcoming unlock events across all active contracts. PRO+, keyed only. */
export interface TokenUnlocksResponse {
  window: { within: TokenUnlocksWithin; from: string; to: string };
  unlocks: TokenUnlockEvent[];
  pagination: { limit: number; count: number; total_in_window: number; has_more: boolean };
  meta?: Record<string, unknown>;
}

/**
 * Payload of a `token:lock` WS event (channel `token:locks`) — pushed by the
 * lock-tracker the moment a NEW contract's account is first seen (~seconds after
 * the create tx). A compact writer payload, NOT the full live-derived REST row:
 * poll GET /tokens/{mint}/locks for the live state. Updates (claims / cancels /
 * closes) are NOT pushed on a plain subscription — since 2026-09-23 they are
 * opt-in lifecycle events on the same channel (`filters.lifecycle: true`, see
 * {@link TokenLockLifecycleFilters} / {@link TokenLockLifecycleEvent}).
 */
export interface TokenLockStreamEvent {
  lock_account: string;
  program: TokenLockProgram;
  mint: string;
  kind: TokenLockKind;
  sender: string | null;
  recipient: string | null;
  /** Base-unit STRING. */
  amount_raw: string;
  /** May be null on the very first sighting of a mint. */
  decimals: number | null;
  start_at: string | null;
  cliff_at: string | null;
  end_at: string | null;
  name: string | null;
  tx_signature: string | null;
  slot: number | null;
  created_at: string;
}

/* ── Lock lifecycle on `token:locks` (WS Phase 3, 2026-09-23 — opt-in) ── */

/** Lifecycle event names delivered on `token:locks` to a subscription with `filters.lifecycle: true`. */
export type TokenLockLifecycleEventName =
  | "token:lock_claimed"
  | "token:lock_cancelled"
  | "token:lock_closed"
  | "token:lock_updated"
  | "token:unlock_upcoming"
  | "token:unlock_available";

/** Kind of unlock instant a schedule event describes. */
export type TokenUnlockKind = "cliff" | "period" | "final" | "tranche";

/**
 * Subscribe filters that switch `token:locks` to lifecycle mode. Without
 * `lifecycle: true` the channel carries only the `token:lock` create event,
 * byte-identical. Per (named) subscription, AND-combined; a malformed value
 * refuses the channel (`channels_rejected`) or the update (`invalid_filters`).
 */
export interface TokenLockLifecycleFilters {
  lifecycle: true;
  /** Subset of the lifecycle event names. Create events always pass. */
  events?: TokenLockLifecycleEventName[];
  /** Narrows schedule events only. */
  unlock_kinds?: TokenUnlockKind[];
  /** Default false: Streamflow keeper-cranked withdrawals (~90 % of claims) are hidden unless true. */
  include_automatic_claims?: boolean;
  /** Token scope for creates AND lifecycle (≤ 500); applied only with `lifecycle: true`. */
  mints?: string[];
}

/** Fields every Solana lifecycle event carries. Frame `id` = `<event>:<event_key>`. */
export interface TokenLockLifecycleBase {
  event_key: string;
  lock_account: string;
  mint: string;
  program: TokenLockProgram;
  /** Null on schedule events. */
  slot: number | null;
  observed_at: string | null;
  decimals?: number | null;
}

/** `token:lock_claimed` — withdrawn increased since the tracker's last observed state. */
export interface TokenLockClaimedEvent extends TokenLockLifecycleBase {
  claimed_raw: string;
  withdrawn_raw: string;
  remaining_raw: string;
  partial: boolean;
  automatic_withdrawal: boolean | null;
  before: { withdrawn_raw: string };
  after: { withdrawn_raw: string };
  tx_signature: string | null;
}

/** `token:lock_cancelled`. */
export interface TokenLockCancelledEvent extends TokenLockLifecycleBase {
  cancelled_at: string;
  withdrawn_raw: string | null;
  amount_raw: string | null;
  before: { cancelled_at: null; status: TokenLockStatus | null };
  after: { cancelled_at: string; status: TokenLockStatus | null };
  tx_signature: string | null;
}

/** `token:lock_closed` — Streamflow `closed` flag, or the account closed on chain. */
export interface TokenLockClosedEvent extends TokenLockLifecycleBase {
  reason: "closed_flag" | "account_closed";
  withdrawn_raw?: string | null;
  amount_raw?: string | null;
  before: { status: TokenLockStatus | null };
  after: { status: "closed" };
  tx_signature: string | null;
}

/** `token:lock_updated` — one event per change; `before` / `after` hold only the changed fields. */
export interface TokenLockUpdatedEvent extends TokenLockLifecycleBase {
  change: "topup" | "extended" | "schedule_changed" | "recipient_changed";
  added_raw?: string;
  fields?: string[];
  before: Record<string, string | number | null>;
  after: Record<string, string | number | null>;
  tx_signature: string | null;
}

/**
 * `token:unlock_upcoming` (next unlock within 24 h) / `token:unlock_available`
 * (passed within the last 30 min — claimable PER THE SCHEDULE, NOT claimed).
 */
export interface TokenUnlockScheduleEvent extends TokenLockLifecycleBase {
  unlock_at: string;
  unlock_kind: TokenUnlockKind;
  amount_raw: string | null;
  amount_reason: string | null;
  unlocked_total_raw: string | null;
  release_model: "periodic" | "continuous" | "tranched";
  claimable?: true;
  kind: TokenLockKind | null;
  sender: string | null;
  recipient: string | null;
  locked_amount_raw: string | null;
  withdrawn_raw: string | null;
}

/** Any lifecycle payload on `token:locks` — narrow on the frame's `event`. */
export type TokenLockLifecycleEvent =
  | TokenLockClaimedEvent
  | TokenLockCancelledEvent
  | TokenLockClosedEvent
  | TokenLockUpdatedEvent
  | TokenUnlockScheduleEvent;

/* ── WS Phase 4 (2026-09-23): live candles, risk inputs, wallet scores ── */

/**
 * `token:candles` subscribe filters (PRO+). `mints` is REQUIRED (base58) and
 * capped per CONNECTION across named subscriptions — PRO 25 / ULTRA 100 /
 * BUSINESS 250, a budget separate from `token:prices`. Over the cap, a missing
 * scope or a non-boolean `updates` rejects the channel, never truncates.
 */
export interface TokenCandlesFilters {
  mints: string[];
  /** Also receive the in-progress minute as `candle:update` (a state stream). Default false. */
  updates?: boolean;
}

/**
 * `candle:closed` frame `data` on `token:candles` — the STORED 1-minute row
 * (`token_ohlc_1m`), identical live and on a durable resume. Every key is
 * always present (null when unknown). Frame id =
 * `candle:solana:<mint>:<bucket_start epoch s>` (not event-prefixed). A fully
 * flat zero-trade candle (o = h = l = c, trades 0) is never emitted.
 */
export interface TokenCandleClosedEvent {
  chain:               "solana";
  mint:                string;
  bucket_start:        string;
  /** bucket_start + 60 s. */
  bucket_end:          string;
  /** When the row was first written (≈ ≤ 25 s after bucket_end). */
  closed_at:           string | null;
  open_price_usd:      number | null;
  high_price_usd:      number | null;
  low_price_usd:       number | null;
  close_price_usd:     number | null;
  open_mc_usd:         number | null;
  high_mc_usd:         number | null;
  low_mc_usd:          number | null;
  close_mc_usd:        number | null;
  open_liquidity_usd:  number | null;
  close_liquidity_usd: number | null;
  close_supply:        number | null;
  volume_usd:          number | null;
  volume_mev_usd:      number | null;
  buy_volume_usd:      number | null;
  sell_volume_usd:     number | null;
  trades:              number | null;
  buy_count:           number | null;
  sell_count:          number | null;
  dex:                 string | null;
  pool_address:        string | null;
  write_id:            string | null;
  final:               true;
  source:              "token_ohlc_1m";
}

/**
 * `candle:update` frame `data` (only with `filters.updates: true`) — the
 * producer's in-progress minute, ≤ 1 per mint per second. A state stream: no
 * id / seq, never replayed, no snapshot on subscribe.
 */
export interface TokenCandleUpdateEvent {
  chain:           "solana";
  mint:            string;
  bucket_start:    string;
  bucket_end:      string;
  open_price_usd:  number | null;
  high_price_usd:  number | null;
  low_price_usd:   number | null;
  close_price_usd: number | null;
  close_mc_usd:    number | null;
  volume_usd:      number | null;
  trades:          number | null;
  final:           false;
  /** The producer's timestamp of this state (ISO). */
  as_of:           string | null;
  source:          "mc-tracker:open_candle";
}

/** Event types on `token:risk`. */
export type TokenRiskEventName = "risk:authority_changed" | "risk:supply_inflated";

/**
 * `token:risk` subscribe filters (PRO+). `mints` is REQUIRED (base58), capped
 * per connection PRO 25 / ULTRA 100 / BUSINESS 250. Invalid values reject the
 * channel (`channels_rejected`) or the whole update (`invalid_filters`).
 */
export interface TokenRiskFilters {
  mints: string[];
  /** Non-empty subset of the channel's event types. */
  risk_events?: TokenRiskEventName[];
  /** Send one `risk:inputs` snapshot per mint on subscribe / scope change / resume. Default true. */
  risk_snapshot?: boolean;
}

/**
 * `risk:authority_changed` — the stored mint / freeze authority went from not
 * revoked to revoked (once per mint + field, ever), or the Token-2022 transfer
 * fee changed with both values known. Never a re-enable, never a first
 * observation. Frame id = `risk:authority_changed:<event_key>`.
 */
export interface TokenRiskAuthorityChangedEvent {
  chain:                    "solana";
  mint:                     string;
  /** `<mint>:mint_authority:revoked` | `<mint>:freeze_authority:revoked` | `<mint>:transfer_fee:<before>><after>:<observed_at ms>`. */
  event_key:                string;
  field:                    "mint_authority" | "freeze_authority" | "transfer_fee";
  /** `{revoked}` for the authorities, `{transfer_fee_bps}` for the fee. */
  before:                   { revoked: boolean } | { transfer_fee_bps: number };
  after:                    { revoked: boolean } | { transfer_fee_bps: number };
  /** The full picture after the change. */
  mint_authority_revoked:   boolean | null;
  freeze_authority_revoked: boolean | null;
  transfer_fee_bps:         number | null;
  is_token_2022:            boolean | null;
  /** When mc-tracker parsed the mint account that showed the change. */
  observed_at:              string | null;
  /** The parse before: the change happened on chain in between. */
  previous_observed_at:     string | null;
  written_at:               string;
  slot:                     null;
  source:                   "token_prices";
}

/**
 * `risk:supply_inflated` — the first `supply_drift_events` row for the mint
 * reaching a level (warn 0.5 % / danger 5 %). Per-observation drift, not a
 * cumulative inflation. Frame id = `risk:supply_inflated:<event_key>`.
 */
export interface TokenRiskSupplyInflatedEvent {
  chain:               "solana";
  mint:                string;
  /** `<mint>:supply_inflated:warn` | `<mint>:supply_inflated:danger`. */
  event_key:           string;
  level:               "warn" | "danger";
  /** 0.5 (warn) | 5 (danger). */
  threshold_pct:       number;
  /** drift / expected of one drift row, in percent, 4 dp. */
  inflation_pct:       number;
  /** Integer strings. */
  expected_supply_raw: string;
  onchain_supply_raw:  string;
  drift_raw:           string;
  detected_at:         string;
  drift_event_id:      number;
  window_days:         30;
  written_at:          string;
  slot:                null;
  source:              "supply_drift_events";
}

/**
 * `risk:inputs` snapshot frame `data` (frame `snapshot: true`, no id / seq):
 * the CURRENT stored risk inputs of one scoped mint. Not the score or band —
 * `GET /tokens/{mint}/risk` computes those.
 */
export interface TokenRiskInputsSnapshot {
  chain:                    "solana";
  mint:                     string;
  /** false = the mint is not in the price table (every input null). */
  tracked:                  boolean;
  mint_authority_revoked:   boolean | null;
  freeze_authority_revoked: boolean | null;
  transfer_fee_bps:         number | null;
  is_token_2022:            boolean | null;
  authority_observed_at:    string | null;
  /** Worst positive supply drift in the last 30 days; null when none. `level` null below 0.5 %. */
  supply_inflation: {
    inflation_pct: number;
    level:         "warn" | "danger" | null;
    detected_at:   string | null;
    window_days:   30;
  } | null;
  source: "token_prices+supply_drift_events";
}

/** Any event payload on `token:risk` — narrow on the frame's `event`. */
export type TokenRiskEvent = TokenRiskAuthorityChangedEvent | TokenRiskSupplyInflatedEvent;

/** Event types on `wallet:scores`. */
export type WalletScoreEventName = "deployer:tier_changed" | "kol:score_state_changed";

/**
 * `wallet:scores` subscribe filters (PRO+). `wallets` is REQUIRED — base58
 * deployer or KOL wallets — capped per connection per chain PRO 25 / ULTRA 100
 * / BUSINESS 250. A subscription that also holds `rhc:wallet_scores` may mix
 * in 0x addresses; an entry of a chain the subscription does not hold is refused.
 */
export interface WalletScoresFilters {
  wallets: string[];
  /** Optional subset of the held channels' event types (e.g. `"rhc:deployer_tier_changed"` when mixing chains). */
  score_events?: Array<WalletScoreEventName | "rhc:deployer_tier_changed">;
}

/**
 * Where a score event came from. `computed_at` means "recomputed at T", not
 * "changed at T": `live_write` = a bond / deploy re-classified the deployer
 * (real time); `scheduled_recompute` = the 6-hourly stats worker (can lag the
 * stats by hours); `matview_refresh` = the KOL diff after each 10-min refresh.
 */
export type WalletScoreSource = "live_write" | "scheduled_recompute" | "matview_refresh";

/** Solana deployer tier values on `deployer:tier_changed`. */
export type DeployerTierChangeValue = "elite" | "good" | "rising" | "moderate" | "cold" | "unranked";

/**
 * `deployer:tier_changed` — `deployers.tier` changed. Frame id =
 * `deployer:tier_changed:<event_key>`. A wallet appearing is not an event;
 * entering a ranked tier is (`entered_ranking: true`, `tier_before: "unranked"`).
 */
export interface DeployerTierChangedEvent {
  /** `<wallet>:<tier_before>><tier_after>:<txid>`. */
  event_key:       string;
  chain:           "solana";
  wallet:          string;
  tier_before:     DeployerTierChangeValue | null;
  tier_after:      DeployerTierChangeValue | null;
  entered_ranking: boolean;
  is_tracked:      boolean | null;
  /** As of the write. */
  stats: {
    total_tokens_deployed: number | null;
    total_bonded:          number | null;
    instant_bonds:         number | null;
    bonding_rate:          number | null;
    recent_bond_rate:      number | null;
    recent_outcomes:       string | null;
  };
  computed_at: string;
  source:      WalletScoreSource;
}

/** The categorical KOL score fields diffed on `kol:score_state_changed`. */
export interface KolScoreState {
  is_cold:           boolean | null;
  is_heating_up:     boolean | null;
  auto_strategy_tag: KolStrategy | null;
}

/**
 * `kol:score_state_changed` — one event per KOL per `mv_kol_scores` refresh
 * where `is_cold`, `is_heating_up` or `auto_strategy_tag` differs (fields never
 * split). Frame id = `kol:score_state_changed:<event_key>`.
 */
export interface KolScoreStateChangedEvent {
  /** `<wallet>:<computed_at epoch ms>`. */
  event_key:     string;
  chain:         "solana";
  wallet:        string;
  kol_wallet_id: string | null;
  kol_name:      string | null;
  /** All three for a KOL first seen after the seed. */
  changed:       Array<keyof KolScoreState>;
  /** null for a first appearance. */
  before:        KolScoreState | null;
  after:         KolScoreState;
  computed_at:   string;
  source:        "matview_refresh";
  matview:       "mv_kol_scores";
}

/** Any event payload on `wallet:scores` — narrow on the frame's `event`. */
export type WalletScoreEvent = DeployerTierChangedEvent | KolScoreStateChangedEvent;

/* ── pump.fun creator-fee sharing & fee claims — GET /tokens/{mint}/fee-shares, /tokens/fee-claims ── */

/** pump.fun fee event types (`creator_claim` is excluded from the feed unless requested via `type=`). */
export type TokenFeeEventType =
  | "shares_created"
  | "shares_updated"
  | "shares_reset"
  | "distribution"
  | "social_pda_created"
  | "social_claim"
  | "creator_transferred"
  | "creator_claim";

/** A shareholder on a SharingConfig: `{ address, share_bps }` (bps of the creator fee). */
export interface TokenFeeShareEntry {
  address: string;
  share_bps: number;
}

/**
 * A pump_fees SocialFeePda — fees earmarked for a platform identity (platform 2 = X;
 * `user_id` is the platform-native numeric id, NOT the handle) until the identity's
 * owner claims them.
 */
export interface TokenFeeSocialIdentity {
  platform: number;
  /** "x" for platform 2; `platform_<n>` for platforms not yet observed. */
  platform_label: string | null;
  user_id: string;
  /** Base-unit STRING (quote lamports). */
  lifetime_claimed_raw: string;
  lifetime_claimed: number | null;
  lifetime_claimed_usd: number | null;
  last_claimed_at: string | null;
}

/** One shareholder / recipient of a coin's creator fees, with what it has received so far. */
export interface TokenFeeShareholder {
  address: string;
  /** null for a past recipient no longer in the split. */
  share_bps: number | null;
  share_pct: number | null;
  /** The config admin (normally the coin creator). */
  is_admin: boolean;
  /** Address is a pump_fees SocialFeePda — fees earmarked for a platform identity. */
  is_social_pda: boolean;
  social: TokenFeeSocialIdentity | null;
  /** Total received via distributions since 2026-08-17 — base-unit STRING. */
  received_raw: string;
  received: number | null;
  received_usd: number | null;
  payout_count: number;
  last_payout_at: string | null;
}

/** The on-chain SharingConfig of a pump.fun coin (pump_fees PDA ["sharing-config", mint]). */
export interface TokenFeeSharingConfig {
  sharing_config: string;
  admin: string | null;
  admin_revoked: boolean | null;
  status: string | null;
  version: number | null;
  /** true = 100% to the admin, no redirect (pump creates one per coin — a real answer, not "unknown"). */
  is_default: boolean | null;
  /** Share going to NON-admin addresses. */
  redirected_bps: number;
  redirected_pct: number;
  /** Share going to social PDAs. */
  social_bps: number;
  social_pct: number;
  shareholders: TokenFeeShareholder[];
  /** `stream` = our table (only non-default configs are stored); `chain` = live PDA read. */
  source: "stream" | "chain";
  updated_at: string | null;
}

/** Config change / creator transfer on the fee-shares history log. */
export interface TokenFeeShareHistoryEntry {
  id: number;
  type: TokenFeeEventType;
  at: string;
  tx_signature: string;
  actor: string | null;
  admin: string | null;
  recipient: string | null;
  shareholders: TokenFeeShareEntry[] | null;
  amount_raw: string | null;
  amount: number | null;
  social: { platform: number; platform_label: string | null; user_id: string; pda: string | null } | null;
  /** Full decoded Anchor event. */
  payload: Record<string, unknown> | null;
}

/** One `distribute_creator_fees` payout on the fee-shares view. */
export interface TokenFeeDistribution {
  at: string;
  tx_signature: string;
  amount_raw: string;
  amount: number | null;
  amount_usd: number | null;
  shareholders: TokenFeeShareEntry[] | null;
  actor: string | null;
}

/**
 * GET /tokens/{mint}/fee-shares — pump.fun creator-fee sharing on a coin: who the
 * fees are redirected to (SharingConfig), the distribution rollup per recipient,
 * the config change log and recent payouts. **Event history starts 2026-08-17.**
 * PRO+, keyed only.
 */
export interface TokenFeeSharesResponse {
  mint: string;
  /** null when the live read failed on every RPC endpoint (see `config_error`). */
  config: TokenFeeSharingConfig | null;
  config_pda: string;
  config_error: string | null;
  /** Quote asset the fees are paid in (SOL unless a stable-quoted coin). */
  quote: { symbol: string; decimals: number; sol_usd: number | null };
  distributions: {
    count: number;
    total_raw: string;
    total: number | null;
    total_usd: number | null;
    last_at: string | null;
    /** Everyone who received a payout (current + past shareholders), largest first. */
    recipients: TokenFeeShareholder[];
    /** Recipients no longer in the split. */
    past_recipients: TokenFeeShareholder[];
    payouts_considered: number;
    payouts_truncated: boolean;
  };
  /** Config changes + creator transfers, newest first (max 100). */
  history: TokenFeeShareHistoryEntry[];
  recent_distributions: TokenFeeDistribution[];
  meta?: Record<string, unknown>;
}

/** Query params for GET /tokens/fee-claims. */
export interface TokenFeeClaimsParams {
  /** Comma list of {@link TokenFeeEventType} (default: all except `creator_claim`). */
  type?: string;
  mint?: string;
  /** Payout / claim recipient wallet, or the new creator. */
  recipient?: string;
  /** Transaction signer. */
  actor?: string;
  /** Raw platform id (2 = X). */
  social_platform?: number;
  /** Platform-native numeric user id. */
  social_user_id?: string;
  /** Amount floor in SOL. */
  min_sol?: number;
  /** ISO date-time (use `pagination.next_since`). */
  since?: string;
  /** ISO date-time (use `pagination.next_before`). */
  before?: string;
  /** 1–100, default 50. */
  limit?: number;
}

/** Pro-rata payout to one shareholder inside a `distribution` event. */
export interface TokenFeePayout {
  address: string;
  share_bps: number;
  amount_raw: string;
  amount: number | null;
  amount_usd: number | null;
}

/** One decoded pump.fun fee event on the feed. Amounts are quote base units (SOL lamports unless a stable-quoted coin) as STRINGS. */
export interface TokenFeeClaimEvent {
  id: number;
  type: TokenFeeEventType;
  at: string;
  tx_signature: string;
  slot: number | null;
  /** null for social claims and creator vault claims (per identity / per creator). */
  mint: string | null;
  admin: string | null;
  /** Transaction signer. */
  actor: string | null;
  recipient: string | null;
  amount_raw: string | null;
  amount: number | null;
  amount_usd: number | null;
  /** Quote symbol, e.g. "SOL". */
  quote: string;
  social: { platform: number; platform_label: string | null; user_id: string; pda: string | null } | null;
  shareholders: TokenFeeShareEntry[] | null;
  /** `distribution` only: pro-rata amount per shareholder. */
  payouts: TokenFeePayout[] | null;
  /** Full decoded Anchor event. */
  payload: Record<string, unknown> | null;
}

/** GET /tokens/fee-claims — pump.fun fee-event feed, newest first. **History starts 2026-08-17.** PRO+, keyed only. */
export interface TokenFeeClaimsResponse {
  events: TokenFeeClaimEvent[];
  pagination: TokenFeedPagination;
  /** Pointer to the `token:fee_claims` WS channel (event `token:fee_claim`). */
  stream: TokenFeedStreamPointer;
  meta?: Record<string, unknown>;
}

/**
 * Payload of a `token:fee_claim` WS event (channel `token:fee_claims`) — pushed by
 * the fee-claim-tracker the moment the tx confirms. A compact writer payload (flat
 * `event_type` / `block_time` / `social_*` fields), NOT the enriched REST row —
 * no ui / usd amounts or `payouts[]`; call GET /tokens/fee-claims for those.
 */
export interface TokenFeeClaimStreamEvent {
  id: number;
  event_type: TokenFeeEventType;
  tx_signature: string;
  slot: number | null;
  /** The event's own on-chain timestamp. */
  block_time: string;
  /** null for social claims and creator vault claims. */
  mint: string | null;
  sharing_config: string | null;
  admin: string | null;
  actor: string | null;
  recipient: string | null;
  /** Quote base units as a STRING (SOL lamports unless a stable-quoted coin). */
  amount_raw: string | null;
  quote_mint: string | null;
  social_platform: number | null;
  social_user_id: string | null;
  social_fee_pda: string | null;
  shareholders: TokenFeeShareEntry[] | null;
}

/* ── Token surges & revivals (momentum fires) — GET /tokens/surges, WS token:surges ── */

/** `surge` = a token < 30 min old running hard vs its launch MC; `revival` = a token dormant ≥ 24 h that started trading again (confirmed by real buys, never by a price mark). */
export type TokenSurgeKind = "surge" | "revival";
/** Surge tiers — each fires at most once per mint; tiers are independent. Revivals have no tier (`null`). */
export type TokenSurgeTier = "early" | "strong" | "breakout";
/** How the token's birth was established: pre-confirm pump.fun deploy (deshred), confirmed on-chain create, or the first trade the firehose observed. */
export type TokenSurgeBirthSource = "sniper" | "deployer" | "first_seen";
/** `launch` = the first MC sample after birth (≤ 90 s); `late` = the engine first saw the token later (restart mid-life) — the launch multiple is then NOT applied. */
export type TokenSurgeBaselineSource = "launch" | "late";
/** What the burst tape was measured on: 1-minute candles (every DEX we price) or live `token_trades` rows (pump-pipeline mints). */
export type TokenSurgeTapeSource = "candles" | "wallet_trades";
/** Deployer reputation tier as carried on the fire (`unranked` = no score yet). */
export type TokenSurgeDeployerTier = "elite" | "good" | "moderate" | "rising" | "cold" | "unranked";
/** Risk flags a fire can carry — the honest half. Thresholds are echoed in `definitions.risk_flags`. */
export type TokenSurgeRiskFlag =
  | "bundled_launch"
  | "few_buyers"
  | "wash_pattern"
  | "thin_liquidity"
  | "cold_deployer"
  | "sniper_heavy"
  | "early_buyers_exiting"
  | "sell_pressure"
  | "no_tape_trades"
  | "no_prior_price"
  | "mint_authority_active"
  | "transfer_fee";

/**
 * The burst tape — trades since birth (surge) or since the revival minute.
 * `available: false` = no tape covers the window yet (candle lag; every count is
 * null). `unique_buyers` / `unique_wallets` / `trades_per_wallet` are null when
 * the mint is outside `token_trades` coverage (`wallet_data_available: false`) —
 * never inferred.
 */
export interface TokenSurgeTape {
  since: string | null;
  available: boolean;
  source: TokenSurgeTapeSource | null;
  buys: number | null;
  sells: number | null;
  trades: number | null;
  buy_volume_usd: number | null;
  sell_volume_usd: number | null;
  volume_usd: number | null;
  mev_volume_usd: number | null;
  buy_sol: number | null;
  sell_sol: number | null;
  unique_buyers: number | null;
  unique_wallets: number | null;
  trades_per_wallet: number | null;
  wallet_data_available: boolean;
}

/** Tracked-KOL involvement on the tape (max 10 `names`). */
export interface TokenSurgeKol {
  buyers: number;
  buys: number;
  sells: number;
  names: string[];
}

/** The first-20 early-buyer cohort at fire time. */
export interface TokenSurgeEarlyBuyers {
  count: number;
  /** Bought in the same block as ≥ 2 other early buyers. */
  bundled: number;
  cohort_sol: number | null;
  /** Cohort wallets that have already sold. */
  sold: number;
  /** Early buyers that are known sniper wallets. */
  sniper_wallets: number;
}

/** Deployer reputation as carried on the fire (`null` on the event when the deployer is unknown). */
export interface TokenSurgeDeployer {
  wallet: string | null;
  tier: TokenSurgeDeployerTier;
  bonding_rate: number | null;
  total_bonded: number | null;
  total_deployed: number | null;
  runner_rate: number | null;
  labeled_tokens: number | null;
  /** Last-10 outcome string, e.g. "BDDBBDDDBD" (B = bonded, D = dead). */
  recent: string | null;
}

/**
 * +1 h outcome, present on REST rows ≥ 65 min old (computed from candles every
 * 10 min). `priced_after_1h: false` = no candle in the hour — the token stopped
 * being priced, NOT zero. Never on the WS event.
 */
export interface TokenSurgeOutcome {
  computed_at: string;
  mc_usd_1h_after: number | null;
  peak_mc_usd_1h_after: number | null;
  low_mc_usd_1h_after: number | null;
  /** `mc_usd_1h_after ÷ market_cap_usd` at the fire. */
  mc_1h_multiple: number | null;
  /** `peak_mc_usd_1h_after ÷ market_cap_usd` at the fire. */
  peak_1h_multiple: number | null;
  priced_after_1h: boolean;
}

/**
 * Payload of a `token:surge` / `token:revival` WS event (channel `token:surges`)
 * — pushed by the surge-tracker the moment a fire is confirmed. Both kinds share
 * one shape: `tier` is null on revivals; `dormant_hours` / `prev_mc_usd` /
 * `mc_vs_prev_multiple` are null on surges; `baseline_*` / `mc_multiple` /
 * `mc_change_3m_pct` are null on revivals. Nearly every scalar is nullable —
 * a null is "not known", never zero.
 */
export interface TokenSurgeStreamEvent {
  id: number | null;
  kind: TokenSurgeKind;
  tier: TokenSurgeTier | null;
  mint: string;
  symbol: string | null;
  name: string | null;
  /** Venue at birth / classification (what the first_seen rule was judged on). */
  launchpad: string | null;
  /** Where it trades at fire time — a pump token that graduated is `pumpfun` / `pumpswap`. */
  primary_dex: string | null;
  fired_at: string;
  birth_at: string | null;
  birth_source: TokenSurgeBirthSource | null;
  age_seconds: number | null;
  market_cap_usd: number | null;
  liquidity_usd: number | null;
  liquidity_to_mc_ratio: number | null;
  price_usd: number | null;
  /** Surge only: launch MC (`baseline_source: "launch"`). */
  baseline_mc_usd: number | null;
  baseline_source: TokenSurgeBaselineSource | null;
  /** Surge only: `market_cap_usd ÷ baseline_mc_usd`; null when the baseline is `late`. */
  mc_multiple: number | null;
  /** Surge only: climb vs the lowest sample of the last 3 min. */
  mc_change_3m_pct: number | null;
  /** Revival only. */
  dormant_hours: number | null;
  /** Revival only: pre-dormancy candle close MC. */
  prev_mc_usd: number | null;
  /** Revival only: `market_cap_usd ÷ prev_mc_usd`. */
  mc_vs_prev_multiple: number | null;
  peak_mc_usd: number | null;
  pct_of_peak: number | null;
  bonding_progress_pct: number | null;
  is_bonded: boolean | null;
  tape: TokenSurgeTape;
  /** null when the enrichment round-trip failed (`enrichment_available: false`). */
  kol: TokenSurgeKol | null;
  /** null when the enrichment round-trip failed (`enrichment_available: false`). */
  early_buyers: TokenSurgeEarlyBuyers | null;
  deployer: TokenSurgeDeployer | null;
  /** Flat copies of `deployer.wallet` / `deployer.tier` (what the subscribe filter reads). */
  deployer_wallet: string | null;
  deployer_tier: TokenSurgeDeployerTier | null;
  mint_authority_revoked: boolean | null;
  freeze_authority_revoked: boolean | null;
  is_token_2022: boolean | null;
  risk_flags: TokenSurgeRiskFlag[];
  detail_url: string;
  /** false when the one-round-trip enrichment failed (tape / kol / early_buyers then carry zeros / nulls). */
  enrichment_available?: boolean;
}

/** A REST row on GET /tokens/surges — the WS payload plus the +1 h `outcome` (null until the fire is ≥ 65 min old). */
export interface TokenSurgeEvent extends TokenSurgeStreamEvent {
  id: number;
  outcome: TokenSurgeOutcome | null;
}

/** Query params for GET /tokens/surges. */
export interface TokenSurgesParams {
  kind?: TokenSurgeKind;
  /** Surge only — 400 with `kind: "revival"`. */
  tier?: TokenSurgeTier;
  mint?: string;
  /** ISO date-time — only fires after this instant (use `pagination.next_since`). */
  since?: string;
  /** ISO date-time — page back: only fires before this instant (`pagination.next_before`). */
  before?: string;
  min_mc_usd?: number;
  max_mc_usd?: number;
  /** Buys on the tape at fire time ≥. */
  min_buys?: number;
  /** Launchpad at birth, e.g. "pumpfun". */
  launchpad?: string;
  deployer_tier?: TokenSurgeDeployerTier;
  /** Drop rows carrying ANY of these flags (array or comma list; unknown flag → 400 with `known_flags[]`). */
  exclude_flags?: TokenSurgeRiskFlag[] | string;
  /** Only rows with no risk flags at all. */
  only_clean?: boolean;
  /** Also return per-(kind, tier) hit-rates over `days`. */
  stats?: boolean;
  /** Stats window, 1–30, default 7. */
  days?: number;
  /** 1–200, default 50. */
  limit?: number;
}

/** One per-(kind, tier) hit-rate row from `?stats=true`. Out-of-sample by construction. */
export interface TokenSurgeStatsRow {
  kind: TokenSurgeKind;
  tier: TokenSurgeTier | null;
  fires: number;
  /** Fires ≥ 65 min old with a computed outcome — the denominator. */
  with_outcome: number;
  /** MC one hour after the fire ≥ MC at the fire. */
  up_1h: number;
  up_1h_pct: number | null;
  median_peak_multiple: number | null;
  p75_peak_multiple: number | null;
  median_mc_1h_multiple: number | null;
  doubled_1h: number;
  doubled_1h_pct: number | null;
}

export interface TokenSurgeStats {
  days: number;
  note: string;
  rows: TokenSurgeStatsRow[];
}

/** Echo of the filters the request was served with. */
export interface TokenSurgesFilters {
  kind: TokenSurgeKind | null;
  tier: TokenSurgeTier | null;
  mint: string | null;
  launchpad: string | null;
  deployer_tier: TokenSurgeDeployerTier | null;
  min_mc_usd: number | null;
  max_mc_usd: number | null;
  min_buys: number | null;
  exclude_flags: string[];
  only_clean: boolean;
}

/** Per-tier surge thresholds as read from the live rule engine. */
export interface TokenSurgeTierDefinition {
  max_age_seconds: number;
  min_market_cap_usd: number;
  min_launch_multiple: number;
  /** `strong` only. */
  min_3m_climb_multiple?: number;
}

/**
 * The live rule thresholds the response was produced under — read straight from
 * the engine, so they cannot drift from what fires.
 */
export interface TokenSurgeDefinitions {
  surge: {
    early: TokenSurgeTierDefinition;
    strong: TokenSurgeTierDefinition;
    breakout: TokenSurgeTierDefinition;
    min_age_seconds: number;
    sustained_seconds: number;
    birth_sources: TokenSurgeBirthSource[];
    first_seen_launchpads: string[];
    birth_note: string;
    note: string;
  };
  revival: {
    min_dormant_hours: number;
    confirm_window_seconds: number;
    min_buys: number;
    min_buy_volume_usd: number;
    min_market_cap_usd: number;
    min_multiple_vs_prev_mc: number;
    unknown_prev_mc_min_buy_volume_usd: number;
    strong_confirm: { min_buys: number; min_buy_volume_usd: number };
    refire_guard_hours: number;
    note: string;
  };
  shared: {
    min_liquidity_usd: number;
    min_liq_to_mc_ratio: number;
    volume_backing_ratio: number;
    unbacked_max_multiple: number;
    mc_sanity_max_usd: number;
    tape_lag_seconds: number;
    note: string;
  };
  /** Flag → human-readable threshold. */
  risk_flags: Record<string, string>;
  tiers: TokenSurgeTier[];
}

/**
 * GET /tokens/surges — token momentum fires (surges + revivals), newest first,
 * each with the burst tape, KOL involvement, early-buyer cohort, deployer
 * reputation, `risk_flags[]` and (≥ 65 min old) the +1 h `outcome`. PRO+, keyed only.
 */
export interface TokenSurgesResponse {
  events: TokenSurgeEvent[];
  pagination: TokenFeedPagination;
  filters: TokenSurgesFilters;
  /** Only with `stats: true`. */
  stats?: TokenSurgeStats;
  /** Pointer to the `token:surges` WS channel (events `token:surge` / `token:revival`). */
  stream: TokenFeedStreamPointer;
  definitions: TokenSurgeDefinitions;
  note: string;
  meta?: Record<string, unknown>;
}

/**
 * Server-side subscribe filters for the `token:surges` WS channel — pass as the
 * `filters` argument of `stream.subscribe(["token:surges"], filters)`. `tiers`
 * applies to surges only (revivals always pass it); `exclude_flags` drops a fire
 * carrying ANY listed flag.
 */
export interface TokenSurgesSubscribeFilters {
  kinds?: TokenSurgeKind[];
  tiers?: TokenSurgeTier[];
  launchpads?: string[];
  exclude_flags?: TokenSurgeRiskFlag[];
  min_mc_usd?: number;
  max_mc_usd?: number;
  deployer_tier?: TokenSurgeDeployerTier[];
}

export type CandleTimeframe = "1m" | "5m" | "15m" | "1h" | "4h" | "1d";

export interface CandlesParams {
  /** Bar size. Default "1h". */
  tf?: CandleTimeframe;
  /** Most-recent N bars, 1–1000. Default 200. */
  limit?: number;
  /** ISO8601 window start. Defaults to limit×tf before `to`. */
  from?: string;
  /** ISO8601 window end. Defaults to now. */
  to?: string;
}

/** One OHLCV bar. Net-flow fields are present only on ULTRA keys
 * (see `CandlesResponse.net_flow_included`). */
export interface Candle {
  /** Bucket start, ISO8601. */
  t: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume_usd: number;
  trades: number;
  market_cap_usd: number | null;
  // ── ULTRA-only net-flow / liquidity fields ──
  /** Organic BUY volume USD (buy+sell = volume_usd). */
  buy_volume_usd?: number | null;
  /** Organic SELL volume USD. */
  sell_volume_usd?: number | null;
  /** buy_volume_usd − sell_volume_usd — the net-flow signal. */
  net_volume_usd?: number | null;
  buy_count?: number | null;
  sell_count?: number | null;
  volume_mev_usd?: number | null;
  /** Pool liquidity at bar open; with close → LP add/remove delta. */
  open_liquidity_usd?: number | null;
  close_liquidity_usd?: number | null;
  high_mc_usd?: number | null;
  low_mc_usd?: number | null;
}

export interface CandlesResponse {
  mint: string;
  timeframe: CandleTimeframe;
  from: string;
  to: string;
  count: number;
  /** True on ULTRA keys — the net-flow / liquidity fields are populated. */
  net_flow_included: boolean;
  candles: Candle[];
  /** true = the page budget ran out before `limit` candles or `from` was reached; `covered_from` is then the oldest instant actually searched. */
  truncated?: boolean;
  covered_from?: string;
  /** Oldest instant your plan may read (PRO: 30 days); null = no plan floor. */
  history_floor?: string | null;
  /** true = `from` was moved forward to `history_floor`. */
  history_clamped?: boolean;
  /** true = the whole requested window is older than the plan floor (200 with no candles). */
  history_outside_plan?: boolean;
  /** `none`: only stored candles are returned; missing buckets are absent, never synthesized. */
  gap_fill?: "none";
  /** Start of the bucket containing as_of: candles at or after it are still open. */
  open_bucket_start?: string;
  /** False when the per-candle quality lookup failed (null quality = not checked). */
  quality_checked?: boolean;
}

export type TokenFlowWindow = "1h" | "24h";

export interface TokenFlowParams {
  /** Lookback window. Default "1h". */
  window?: TokenFlowWindow;
}

/** Aggregated buy/sell flow for a token over a 1h or 24h window. */
export interface TokenFlowResponse {
  mint: string;
  window: TokenFlowWindow;
  /** ISO8601 window start. */
  from: string;
  unique_wallets: number;
  unique_buyers: number;
  unique_sellers: number;
  buy_count: number;
  sell_count: number;
  total_trades: number;
  buy_sol: number;
  sell_sol: number;
  /** buy_sol − sell_sol — the net SOL flow. */
  net_sol: number;
  trades_per_wallet: number;
  /** v2.22.4 — trade-coverage disclosure; when `in_scope` is false the zero
   * counts mean "not covered", not "no activity". */
  coverage?: TradeCoverage;
}

// ─── Token trade tape (v2.20) ────────────────────────────────────────────────

export interface TokenTradesParams {
  /** 1–500, default 100. */
  limit?: number;
  /** Opaque cursor from `next_cursor` of a previous response. */
  cursor?: string;
  action?: "buy" | "sell";
  /** Filter to a single wallet address. */
  wallet?: string;
  /** Unix epoch seconds — defaults to the full history (from `coverage.history_start`). */
  since?: number;
  /** Unix epoch seconds — default now. */
  until?: number;
  /** `committed` = rows in storage order, resumable with `next_committed_cursor` (default `block_time`). */
  order?: "block_time" | "committed";
  /** `order=committed` only: `next_committed_cursor` of the previous page, unchanged. */
  committed_cursor?: string;
  /** `order=committed` only: Unix milliseconds start (default now - 1 h, at most 48 h back). */
  committed_since?: number;
  /** `order=committed` only: 60-172800 s (default 86400), how much older than its storage time a row may be and still be covered. */
  lookback_s?: number;
}

export interface TokenTrade {
  tx_signature: string;
  wallet_address: string;
  action: "buy" | "sell";
  sol_amount: number;
  token_amount: number;
  /** THIS TRADE's executed price: `sol_amount / token_amount`, so it reconciles
   *  exactly with the amounts on the same row and with the PnL endpoints. Since
   *  `sol_amount` is the wallet's net SOL movement, this is the trader's all-in
   *  effective rate — swap fee and any account rent included — not the pool mid.
   *  `null` for dust and zero-SOL legs (a rugged sell that recovered nothing).
   *
   *  Changed 2026-08-16: previously carried the canonical pool price, which
   *  disagreed with the row's own amounts by a 7.9% median (p90 ~74%). That
   *  value now lives in {@link TokenTrade.market_price_sol}. */
  price_sol: number | null;
  /** {@link TokenTrade.price_sol} in USD at the trade's SOL/USD rate. */
  price_usd: number | null;
  /** The market-cap tracker's canonical pool price sampled near this trade's
   *  slot — one value per token per update, so every trade in the same slot
   *  shares it. Use for a per-token price series independent of trade size and
   *  direction; use `price_sol` for cost basis, fills and PnL. */
  market_price_sol: number | null;
  /** {@link TokenTrade.market_price_sol} in USD. */
  market_price_usd: number | null;
  /** Rank among the token's earliest buyers (1 = first), or null. */
  early_buyer_rank: number | null;
  slot: number | null;
  /** Solana block time (Unix seconds). */
  block_time: number;
  traded_at: string;
  /** `order=committed` only: when the row was stored (insert time, microseconds). */
  committed_at?: string;
  /** `order=committed` only: committed_at - block_time in milliseconds. */
  late_by_ms?: number | null;
  /** `order=committed` only: true when late_by_ms > 60000 (never a live frame). */
  late?: boolean | null;
  /** When mc-tracker measured market_price_*; null = not recorded for this row. */
  market_price_observed_at?: string | null;
  market_price_observed_at_status?: "observed" | "not_recorded" | "not_applicable";
  /** `mc_tracker` when market_price_observed_at is set; null when we cannot tell. */
  market_price_source?: "mc_tracker" | null;
  /** `last_measured_market_price` = the token's last measured price, NOT the price at this trade. */
  market_price_semantics?: "last_measured_market_price" | null;
}

export interface TokenTradesFilters {
  action: "buy" | "sell" | null;
  wallet: string | null;
  since: number;
  until: number;
}

/** Honesty markers: where the tape starts and what pipeline captured it.
 * v2.22.4 — also returned (as an optional `coverage` block) on bundle, risk,
 * flow, cap-table, buyer-quality and the wallet stats/pnl/positions/holdings/
 * trades endpoints, with the new `in_scope` probe. */
export interface TradeCoverage {
  /** Unix epoch seconds of the first captured trade — history starts 2026-04-12. */
  history_start: number;
  /** Capture scope, e.g. "pump.fun pipeline" — trades outside it are not on the tape. */
  scope: string;
  /** v2.22.4 — `true` = we hold persisted trades for this mint/wallet · `false` =
   * the subject sits outside the launchpad write-gate (read zeros as "not
   * covered", NOT "no activity") · `null` = coverage probe unavailable. */
  in_scope?: boolean | null;
  /** Present when `in_scope` is `false`/`null` (and always on `/risk`) —
   * human-readable explanation of what the coverage gap means. */
  note?: string;
  /** Same value as in_scope: persisted rows exist (presence, not completeness). */
  data_observed?: boolean | null;
  /** Does the CURRENT capture gate admit this mint? */
  eligibility?: TradeEligibility | null;
  eligibility_basis?: string | null;
  /** Always "not_verified": rows existing never proves a complete interval. */
  completeness?: "not_verified";
  /** Persistence size floor of the stored trade tape (server 2026-09-30). */
  size_floor?: TradeSizeFloor;
}

/** Treat unknown future values as "unknown". */
export type TradeEligibility = "eligible" | "lapsed" | "excluded" | "unknown" | "admitted_previously" | "not_applicable";

/**
 * The stored trade tape drops buys under `min_sol` SOL (under `min_stable_usd`
 * when paid in USDC/USDT); sells that RECEIVE SOL are kept at any size. Live
 * streams, prices, market caps and candles are not subject to it.
 */
export interface TradeSizeFloor {
  min_sol: number;
  min_stable_usd: number;
  applies_to: string;
}

/** Back-compat alias — the honesty block is no longer trades-specific. */
export type TokenTradesCoverage = TradeCoverage;

export interface TokenTradesResponse {
  mint: string;
  trades: TokenTrade[];
  /** Pass as `cursor` on the next call. null when the end of the result set is reached. */
  next_cursor: string | null;
  has_more: boolean;
  filters: TokenTradesFilters;
  coverage: TokenTradesCoverage;
  _rid?: string;
  data_contract?: DataContract;
  /** `order=committed` only: the bounds of this page. */
  committed?: TokenTradesCommitted;
  /** `order=committed` only: always present; pass it back as `committed_cursor`. */
  next_committed_cursor?: string;
}

// ─── Token depth / price impact (v2.21) ─────────────────────────────────────

export interface TokenDepthParams {
  /** SOL buy sizes to quote — CSV string (`"0.5,1,5,10"`) or an array of
   * numbers. Max 8 values, each > 0 and ≤ 10000. Default `0.5,1,5,10`. */
  sizes?: string | number[];
}

/** Where the reserves behind a depth quote came from: `"stream"` (constant-
 * product AMMs, served zero-RPC from stream reserves) or `"live_rpc"`
 * (pump.fun/bonk curves, priced from a live read of the curve's VIRTUAL
 * reserves). */
export type TokenDepthSource = "stream" | "live_rpc";

/** Fields shared by supported (`pools[]`) and unsupported
 * (`unsupported_pools[]`) entries. */
export interface TokenDepthPoolBase {
  pool_address: string;
  dex: string;
  quote_mint: string;
  /** Pool math classification — `"constant_product"`, `"curve"`,
   * `"concentrated"`, or `null` when not yet classified. */
  pool_model: string | null;
  /** Rounded USD liquidity, or `null` when unknown. */
  liquidity_usd: number | null;
  /** True when the pool saw a swap within the last hour. */
  is_active: boolean;
}

/** Impact quote for one requested SOL buy size against one pool. */
export interface TokenDepthQuote {
  size_sol: number;
  /** Tokens received for `size_sol` after the pool fee. */
  tokens_out: number;
  /** Average execution price in SOL per token for this size. */
  avg_price_sol: number;
  /** Price impact vs spot, % (rounded to 2dp). */
  price_impact_pct: number;
}

/** SOL required to move the pool's spot price up by N%. */
export interface TokenDepthToMovePrice {
  "1pct": number;
  "5pct": number;
  "10pct": number;
}

/** One depth-computable pool. */
export interface TokenDepthPool extends TokenDepthPoolBase {
  depth_available: true;
  /** The model the depth math ran on (matches `pool_model`). */
  model: string;
  /** Concentrated pools only: the program-exact model that produced the numbers. */
  model_detail?: "meteora_dlmm_bins" | "raydium_clmm_ticks" | "meteora_damm_v2_full_range";
  /** Meteora DAMM v2 only: the proven Pool account (`pool_address` is the vault). */
  pool_account?: string;
  /** Swap fee, % (e.g. 0.25). */
  fee_pct: number;
  /** `observed_event` (PumpSwap virtual-reserve model), `dynamic_fee_at_quote_time`
   * (Meteora DLMM base + variable fee) or `amm_config_at_quote_time`. Absent =
   * static venue fee. */
  fee_basis?: "observed_event" | "dynamic_fee_at_quote_time" | "amm_config_at_quote_time";
  /** Meteora DLMM only: the loaded bin range and its slot; quotes never walk outside it. */
  bins_window?: { from_bin: number; to_bin: number; slot: number };
  /** Raydium CLMM only: the loaded tick range [from_tick, to_tick) in the buy
   * direction and its slot. */
  ticks_window?: { from_tick: number; to_tick: number; slot: number };
  source: TokenDepthSource;
  /** Age of the stream reserves in ms (time since the pool's last swap); 0 for
   * `live_rpc` reads. */
  reserves_age_ms: number;
  /** Current spot price in SOL per token. */
  spot_price_sol: number;
  /** One entry per requested size, aligned with `sizes_sol`. */
  quotes: TokenDepthQuote[];
  to_move_price: TokenDepthToMovePrice;
}

/** A pool we track but can't compute depth for — returned with a `reason`
 * (e.g. `"concentrated_liquidity_depth_not_supported"`, `"pool_model_unknown"`,
 * `"curve_depth_not_yet_supported"`, `"curve_graduated_use_amm_pool"`,
 * `"reserves_unavailable"`) rather than a wrong number. */
export interface TokenDepthUnsupportedPool extends TokenDepthPoolBase {
  reason: string;
  /** With reason `"dlmm_insufficient_liquidity_in_loaded_bins"`: the largest SOL input (incl. fees) the loaded bins can absorb (0 = no buy-side liquidity in the window). */
  fillable_up_to_sol?: number;
}

/** Per-pool price-impact / slippage depth. Impact is per-pool, not
 * router-optimal. **PRO/ULTRA only.** */
export interface TokenDepthResponse {
  mint: string;
  /** True when at least one pool has computable depth. False with empty
   * arrays when no pools are tracked for the mint. */
  found: boolean;
  /** SOL/USD used to convert stable-quoted pools, or `null`/absent when
   * unavailable or no pools are tracked. */
  sol_usd?: number | null;
  /** The effective (validated, de-duplicated, sorted) SOL sizes quoted. */
  sizes_sol: number[];
  /** Deepest depth-computable pool by `liquidity_usd`, or `null`/absent. */
  primary_pool?: string | null;
  pools: TokenDepthPool[];
  unsupported_pools: TokenDepthUnsupportedPool[];
  note?: string;
  /** Only with a concentrated depth model enabled: largest known pool vs the
   * reported pool; routing is single-pool only. */
  pool_selection?: {
    largest_known_pool: string;
    largest_known_pool_supported: boolean;
    primary_pool: string | null;
    routing: "single_pool_only";
  };
  _rid?: string;
}

/** Payload of a `token:graduation` stream event — every pump.fun graduation
 * (bonding curve complete → PumpSwap migration), tracked deployer or not. */
export interface GraduationEvent {
  token_mint: string;
  token_name: string | null;
  token_symbol: string | null;
  time_to_bond_minutes: number | null;
  deployer_wallet: string | null;
  /** 'unranked' when the deployer is unknown to deployer-hunter. */
  deployer_tier: string;
  market_cap_usd: number | null;
  bonded_at: string;
}

export interface AlphaBuyerQualityBatchResponse {
  tokens: AlphaBuyerQualityResponse[];
  count: number;
  /** Number of mints that were served from the shared LRU cache without a DB query. */
  cache_hits: number;
  _rid?: string;
}

// ─── Universal wallet types (/wallet/{address}/*) ─────────────────────────────
// New 2026-05-20. Works on any Solana wallet, not just curated KOLs. Backed by
// FIFO cost-basis math over the last 90 days of token_trades. Cached in
// wallet_analyses with dynamic TTL (5min/1h/24h). Cache hits don't count
// against your daily quota.

export interface WalletStats {
  first_seen: string;
  last_seen:  string;
  total_trades: number;
  buys:  number;
  sells: number;
  bought_sol: number;
  sold_sol:   number;
  unique_tokens: number;
  /** Lookback window in days — currently 90. */
  window_days: number;
}

/** Bot-likelihood grade from the alpha classifier. Text enum — NOT a number. */
export type BotConfidence = "none" | "low" | "medium" | "high";

/** Rolling dump-cluster stats for a wallet (trailing 42 days, refreshed daily).
 * A "dump cohort" is a first-20 buyer appearance on a token that peaked <15min
 * after deploy. `null` on the parent means the wallet has no cohort record. */
export interface DumpClusterStats {
  dump_cohorts: number;
  runner_cohorts: number;
  total_cohorts: number;
  as_of: string;
}

export interface WalletFlags {
  is_kol:   boolean;
  kol_name: string | null;
  /** True if the wallet exists in mv_alpha_wallets (≥1 early-buyer record). */
  is_alpha_tracked: boolean;
  /**
   * Bot-likelihood grade from the alpha classifier.
   * **v2.20 type fix (breaking-ish):** previously typed `number | null`, but the
   * API always returned `null` due to a server bug. The bug is fixed and the
   * real value is a STRING enum ("none"/"low"/"medium"/"high"), never a number.
   */
  bot_confidence:      BotConfidence | null;
  alpha_win_rate:      number | null;
  alpha_net_pnl_sol:   number | null;
  alpha_tokens_traded: number | null;
  is_deployer: boolean;
  deployer_tokens_deployed: number | null;
  deployer_bonding_rate:    number | null;
  /** v2.20 — wallet appears on the known-sniper list. Pump.fun-pipeline scoped:
   * `false` means "not observed", NOT verified clean. */
  is_sniper?: boolean;
  /** v2.20 — wallet appears on the bundler list (lifetime flag; never expires).
   * Pump.fun-pipeline scoped: `false` = not observed, not verified clean. */
  is_bundler?: boolean;
  /** v2.20 — wallet is on the rolling-42d dump-cluster list (see `dump_cluster`
   * for the underlying cohort counts). `false` = not observed. */
  is_dumper?: boolean;
  /** v2.20 — dump-cluster cohort stats behind `is_dumper`, or null when the
   * wallet has no cohort record. */
  dump_cluster?: DumpClusterStats | null;
  /** v2.22.4 — semantics reminder carried in-band: `is_sniper`/`is_bundler`/
   * `is_dumper` are launchpad-pipeline scoped, so `false` means "not observed
   * in covered trades", not "verified clean". */
  coverage_note?: string;
}

// ─── Wallet batch classify (v2.20) ──────────────────────────────────────────

/** One wallet's reputation flags in a batch-classify response. Values match the
 * `flags` block of `GET /wallet/{address}` exactly. All flags are pump.fun-
 * pipeline scoped — `false` means "not observed by our pipeline", NOT verified
 * clean. `is_bundler` is a lifetime flag; `is_dumper` is rolling-42d. */
export interface WalletClassification {
  address: string;
  is_sniper: boolean;
  /** Lifetime flag — once a bundler, always flagged. */
  is_bundler: boolean;
  /** Rolling 42-day window — drops off when the behavior stops. */
  is_dumper: boolean;
  is_kol: boolean;
  kol_name: string | null;
  bot_confidence: BotConfidence | null;
  dump_cluster: DumpClusterStats | null;
  /** 2026-10: whether each flag's rule actually evaluated this wallet.
   * `evaluated: false` means the boolean is "no evidence", not "verified clean". */
  label_coverage?: Record<"sniper" | "bundler" | "dumper" | "kol", LabelCoverageEntry>;
}

export type LabelCoverageReason =
  | "flagged" | "rule_evaluated" | "insufficient_sample" | "not_checked_budget"
  | "sample_unavailable" | "population_not_checked" | "no_cohort_stats" | "registry";

export interface LabelCoverageEntry {
  evaluated: boolean;
  reason: LabelCoverageReason;
}

export interface WalletBatchClassifyResponse {
  wallets: WalletClassification[];
  count: number;
  as_of: string;
  /** 2026-10: label rule version, e.g. `wallet-labels/368-v1`. */
  rule_version?: string;
  /** 2026-10: one sentence per label describing its population and window. */
  evidence_horizon?: { sniper: string; bundler: string; dumper: string; kol: string };
  _rid?: string;
}

// v1.8.1 enrichments — additive, nullable. Old SDK consumers ignoring these
// fields keep working when the server adds more enrichment fields.
export interface WalletTopToken {
  token_mint:       string;
  token_symbol:     string | null;
  buys:             number;
  sells:            number;
  sol_in:           number;
  sol_out:          number;
  realized_pnl_sol: number;
  current_mc_usd:   number | null;
  peak_mc_usd:      number | null;
  last_traded_at:   string;
  realized_status?: "known" | "partial" | "unknown";
  /** Sells whose proceeds went to another wallet. 0 when complete. */
  unattributed_sells?: number;
  /** Cost basis consumed by unattributed sells; not in realized_pnl_sol. */
  unknown_realized_cost_basis_sol?: number;
}

export interface WalletTradingStyle {
  total_trades:            number;
  avg_trade_size_sol:      number;
  /** 0-1: fraction of trades with early_buyer_rank ≤ 10. */
  sniper_rate:             number;
  early_entries:           number;
  /** 0-1: fraction of tokens with both buys and sells. */
  round_trip_rate:         number;
  tokens_with_round_trips: number;
  median_hold_minutes:     number | null;
  dominant_action:         "buy" | "sell" | "balanced";
}

export interface WalletDeployerTierEntry {
  /** "elite" | "good" | "rising" | "moderate" | "cold" | "unranked" */
  tier:  string;
  count: number;
}

export interface WalletDeployerBreakdown {
  total_tokens:      number;
  tracked_deployers: number;
  by_tier:           WalletDeployerTierEntry[];
}

export interface WalletRecentTrade {
  token_mint:    string;
  token_symbol:  string | null;
  action:        "buy" | "sell";
  sol_amount:    number;
  block_time:    number;
  traded_at:     string;
  tx_signature:  string;
}

export interface WalletStandoutTrade {
  token_mint:    string;
  token_symbol:  string | null;
  pnl_sol:       number;
  sol_in:        number;
  sol_out:       number;
  roi_pct:       number;
}

export interface WalletBiggestMiss {
  token_mint:           string;
  token_symbol:         string | null;
  actual_sol_out:       number;
  potential_sol_at_ath:  number;
  missed_sol:           number;
  ath_mc_usd:           number;
  sold_at_mc_usd:       number | null;
}

export type WalletVerdictTone = "green" | "red" | "amber" | "muted";

export interface WalletVerdict {
  label:       string;
  description: string;
  tone:        WalletVerdictTone;
}

export interface WalletDerivedStats {
  win_rate:               number | null;
  roi_pct:                number | null;
  total_realized_pnl_sol: number;
  best_trade:             WalletStandoutTrade | null;
  worst_trade:            WalletStandoutTrade | null;
  biggest_miss:           WalletBiggestMiss | null;
  verdict:                WalletVerdict | null;
}

export interface WalletStatsResponse {
  address: string;
  /** Null if the wallet has no trades in the window but does appear in flag tables. */
  stats: WalletStats | null;
  flags: WalletFlags;
  /** Top traded tokens with realized PnL (v1.8.1+). Optional for forward-compat. */
  top_tokens?:         WalletTopToken[];
  /** Trading-style signals (v1.8.1+): avg size, sniper rate, round-trip rate, hold time. */
  trading_style?:      WalletTradingStyle | null;
  /** Pump.fun deployer-tier distribution this wallet bought from (v1.8.1+). */
  deployer_breakdown?: WalletDeployerBreakdown | null;
  /** Last 10 raw trades with symbols joined (v1.8.1+). */
  recent_trades?:      WalletRecentTrade[];
  /** Derived analytics: win rate, ROI, best/worst trade, biggest miss, verdict (v1.9+). */
  derived?:            WalletDerivedStats;
  /** v2.22.4 — trade-coverage disclosure; when `in_scope` is false an empty
   * `stats` block means "outside the write-gate", not "never traded". */
  coverage?: TradeCoverage;
  /**
   * Server 2026-10-01 — present (`true`) only when the 90-day aggregation
   * failed: `stats: null` is then UNKNOWN, not an inactive wallet.
   */
  stats_unavailable?: boolean;
  /** Present (`true`) only when one or more enrichment queries failed; see `degraded_fields`. */
  enrichment_unavailable?: boolean;
  /**
   * Enrichment blocks whose query failed (e.g. a database timeout). Their
   * `null` / `[]` is UNKNOWN, not "no data"; retry later. `biggest_miss`
   * refers to `derived.biggest_miss`.
   */
  degraded_fields?: Array<"top_tokens" | "trading_style" | "deployer_breakdown" | "recent_trades" | "biggest_miss" | (string & {})>;
  _rid?: string;
  /** `fresh` / `stale` (last complete result, at most 5 min old) / `unavailable`. */
  stats_status?: "fresh" | "stale" | "unavailable";
  /** When the served stats were computed. Null when stats_status is unavailable. */
  stats_computed_at?: string | null;
  /** Fixed sentence on the known-basis PnL rule. */
  pnl_basis_note?: string;
  /** Empty when complete. */
  incomplete_reasons?: PnlIncompleteReason[];
}

export interface WalletPnlSummary {
  realized_sol:   number;
  unrealized_sol: number;
  total_pnl_sol:  number;
  total_bought_sol: number;
  total_sold_sol:   number;
  /** Closed-position win count (not per-trade). */
  wins:   number;
  /** Closed-position loss count. */
  losses: number;
  win_rate: number | null;
  /** Gross wins / gross losses. null when there are no losses (undefined math). */
  profit_factor:       number | null;
  avg_hold_minutes:    number | null;
  median_hold_minutes: number | null;
  /** Running peak-to-trough drawdown on the realized SOL curve. */
  max_drawdown_sol: number;
  open_positions_count:   number;
  closed_positions_count: number;
  total_tokens_traded:    number;
  best_realized:  { token_mint: string; realized_sol: number } | null;
  worst_realized: { token_mint: string; realized_sol: number } | null;
}

export interface WalletPnlCurvePoint {
  /** YYYY-MM-DD (UTC). */
  date: string;
  day_pnl: number;
  cumulative_pnl: number;
  trades: number;
}

export interface WalletClosedPosition {
  token_mint: string;
  buy_count:  number;
  sell_count: number;
  bought_sol: number;
  sold_sol:   number;
  pnl_sol:    number;
  /** realized_sol / total_bought_sol × 100. */
  roi_pct:    number | null;
  /** First buy → last sell, in minutes. */
  hold_minutes: number | null;
  result: "win" | "loss" | "breakeven";
  first_trade: string | null;
  last_trade:  string | null;
  /** `partial` = some disposals unknown (pnl_sol is the known part); `unknown` = only unknown disposals. */
  realized_status?: "known" | "partial" | "unknown";
  /** Cost basis of lots consumed by unknown disposals; not in pnl_sol. */
  unknown_realized_cost_basis_sol?: number;
}

export interface WalletOpenPosition {
  token_mint: string;
  token_amount:   number;
  cost_basis_sol: number;
  avg_entry_price_sol: number;
  /** Live from mc-tracker. null if the mint has no current price (delisted / never indexed). */
  current_price_sol: number | null;
  current_value_sol: number | null;
  unrealized_sol:    number | null;
  unrealized_pct:    number | null;
  first_buy_at: string | null;
  buys_in_position: number;
  /** 2026-10: positions are FIFO-open DEX buys (a trade position), not a proven holding. */
  position_basis?: "swap_derived";
  /** 2026-10: `verified` = an on-chain balance snapshot confirmed this position. */
  holding_status?: "verified" | "unverified";
  holding_unverified_reason?:
    | "not_checked" | "no_fresh_snapshot" | "snapshot_unreadable"
    | "snapshot_older_than_trades" | "decimals_mismatch" | "balance_invalid" | null;
  /** `partial` = a verified balance exceeds the trade position; the excess
   * arrived without a swap and has no cost basis. */
  cost_basis_status?: "known" | "partial";
  /** Present (non-null) only when `holding_status` is `verified`. */
  holding?: WalletPositionHolding | null;
  /** `scope=recent` answers that do not cover the full window: the pre-scope cost basis is unknown, never 0. */
  pre_scope_cost_basis?: "unknown";
}

/** 2026-10: proven on-chain holding for one swap-derived position. */
export interface WalletPositionHolding {
  status: "HELD" | "PARTIALLY_REDUCED" | "TRANSFERRED_OR_DISPOSED" | "EXTERNAL_INFLOW";
  onchain_balance: number;
  held_known_amount: number;
  external_inflow_amount: number;
  cost_basis_held_sol: number;
  unrealized_known_sol: number | null;
  /** Cost of FIFO lots no longer in the wallet. Outcome unknown: neither realized nor unrealized. */
  cost_basis_not_held_sol: number;
  verified_at: string;
  source: "wallet_holdings_cache";
}

/** 2026-10: summary of the proven-holding check over the returned open positions. */
export interface WalletHoldingCheck {
  mode: "off" | "cache";
  source: "wallet_holdings_cache" | null;
  verified_at: string | null;
  verified: number;
  unverified: number;
  held: number;
  partially_reduced: number;
  transferred_or_disposed: number;
  external_inflow: number;
  note: string;
}

export interface WalletPnlNotes {
  /** Cost basis is observable only from this timestamp onwards (data window cutoff). */
  cost_basis_observable_from: string;
  /** Present when the 50k-trade hard cap was hit; older trades aren't factored in. */
  truncated_trades?: number;
}

export interface WalletPnlResponse {
  address: string;
  window_days: number;
  summary: WalletPnlSummary;
  /** Sparse daily UTC buckets — only days with at least one realized event. */
  pnl_curve: WalletPnlCurvePoint[];
  /** Sorted by pnl_sol DESC — best winners first. */
  closed_positions: WalletClosedPosition[];
  open_positions:   WalletOpenPosition[];
  notes: WalletPnlNotes;
  /** 2026-10: proven-holding check summary. Absent on older responses. */
  holding_check?: WalletHoldingCheck;
  cache_hit?: boolean;
  /** Only present on cache hits. */
  computed_at?: string;
  /** Only present on cache misses — TTL for this row in wallet_analyses. */
  ttl_seconds?: number;
  /** Seconds since `computed_at` (source age survives a cache hit). */
  cache_age_seconds?: number;
  /** Cache hits: head_checked (no newer trade) | unverified (the check failed). */
  cache_validation?: "head_checked" | "unverified";
  /** A cache row existed but the wallet traded since; this response was recomputed. */
  cache_invalidated?: "new_activity";
  /** v2.22.4 — trade-coverage disclosure; `in_scope: false` means the PnL is
   * built from zero covered trades, not that the wallet never traded. */
  coverage?: TradeCoverage;
  _rid?: string;
  data_contract?: DataContract;
  /** Empty when complete. */
  incomplete_reasons?: PnlIncompleteReason[];
  /** `scope=recent` only: true when no older trade exists in the window. */
  covers_full_window?: boolean;
  /** `scope=recent` only. */
  trade_cap?: number;
  /** `scope=recent` only: trades this PnL was computed from (at most trade_cap). */
  trades_used?: number;
  /** `scope=recent` only: why older trades were not read. */
  truncated_by?: "trade_cap" | "time_budget" | null;
}

export interface WalletPositionsResponse {
  address: string;
  positions: WalletOpenPosition[];
  /** 2026-10: proven-holding check summary. Absent on older responses. */
  holding_check?: WalletHoldingCheck;
  cache_hit?: boolean;
  computed_at?: string | null;
  ttl_seconds?: number | null;
  /** Seconds since `computed_at` (source age survives a cache hit). */
  cache_age_seconds?: number;
  /** Cache hits: head_checked (no newer trade) | unverified (the check failed). */
  cache_validation?: "head_checked" | "unverified";
  /** A cache row existed but the wallet traded since; this response was recomputed. */
  cache_invalidated?: "new_activity";
  /** v2.22.4 — trade-coverage disclosure (additive). */
  coverage?: TradeCoverage;
  _rid?: string;
  /** Empty when complete. */
  incomplete_reasons?: PnlIncompleteReason[];
}

export interface WalletHoldingsParams {
  /** 1–500, default 200. */
  limit?: number;
  /** Minimum USD value per holding to include, default 0. */
  min_value_usd?: number;
}

/** One current on-chain holding — an SPL or Token-2022 token account balance,
 * enriched with our price/MC/name data plus a `transfer_delta` vs the wallet's
 * trade-derived net position. */
export interface Holding {
  mint: string;
  symbol: string | null;
  name: string | null;
  amount: number;
  amount_raw: string;
  decimals: number;
  token_program: "spl" | "token2022";
  price_usd: number | null;
  value_usd: number | null;
  market_cap_usd: number | null;
  is_bonded: boolean | null;
  /** Trade-derived net position from FIFO math over the data window, or null. */
  trade_derived_amount: number | null;
  /** On-chain `amount` − `trade_derived_amount`. Nonzero exposes tokens that
   * arrived/left WITHOUT a swap (airdrops, insider funding, wallet-hopping). */
  transfer_delta: number | null;
}

export interface WalletHoldingsResponse {
  address: string;
  sol_balance: number;
  holdings: Holding[];
  summary: {
    token_accounts: number;
    non_zero: number;
    returned: number;
    priced: number;
    total_value_usd: number;
    truncated: boolean;
  };
  verified_at: string;
  trade_window_days: number;
  cache_hit: boolean;
  ttl_seconds: number;
  /** v2.22.4 — trade-coverage disclosure for the trade-derived enrichments
   * (`transfer_delta`, cost-basis fields); the holdings themselves are live
   * on-chain reads and unaffected. */
  coverage?: TradeCoverage;
}

export interface WalletTradesParams {
  /** 1–500, default 100. */
  limit?: number;
  /** From `next_cursor` of a previous response. */
  cursor?: string;
  action?: "buy" | "sell";
  /** Filter to a single token mint. */
  token_mint?: string;
  /** Unix epoch seconds — default now-90d. */
  since?: number;
  /** Unix epoch seconds — default now. */
  until?: number;
}

export interface WalletTrade {
  tx_signature: string;
  token_mint:   string;
  action: "buy" | "sell";
  sol_amount:   number;
  token_amount: number;
  /** This trade's executed price — `sol_amount / token_amount`. Added 2026-08-16;
   *  this route returned amounts and no price before. See {@link TokenTrade}. */
  price_sol:        number | null;
  /** {@link WalletTrade.price_sol} in USD. */
  price_usd:        number | null;
  /** Canonical pool price near this trade's slot — NOT this trade's price. */
  market_price_sol: number | null;
  /** {@link WalletTrade.market_price_sol} in USD. */
  market_price_usd: number | null;
  block_time:   number;
  traded_at:    string;
  /** When mc-tracker measured market_price_*; null = not recorded for this row. */
  market_price_observed_at?: string | null;
  market_price_observed_at_status?: "observed" | "not_recorded" | "not_applicable";
  /** `mc_tracker` when market_price_observed_at is set; null when we cannot tell. */
  market_price_source?: "mc_tracker" | null;
  /** `last_measured_market_price` = the token's last measured price, NOT the price at this trade. */
  market_price_semantics?: "last_measured_market_price" | null;
}

export interface WalletTradesFilters {
  action: "buy" | "sell" | null;
  token_mint: string | null;
  since: number;
  until: number;
}

export interface WalletTradesResponse {
  address: string;
  trades:  WalletTrade[];
  /** Pass as `cursor` on the next call. null when the end of the result set is reached. */
  next_cursor: string | null;
  has_more: boolean;
  filters: WalletTradesFilters;
  /** v2.22.4 — trade-coverage disclosure; an empty tape with `in_scope: false`
   * means "outside the write-gate", not "never traded". */
  coverage?: TradeCoverage;
  _rid?: string;
}

// ─── Token intelligence types (/token/{mint}) ─────────────────────────────────

export type TokenKolSignal = "accumulating" | "distributing" | "neutral";

export interface TokenKolTopBuyer {
  name: string;
  sol_amount: number;
  /** ULTRA only — individual KOL wallet addresses in the top-buyer list. */
  wallet?: string;
}

export interface TokenKolActivity {
  buying_kols: number;
  selling_kols: number;
  net_flow_sol: number;
  signal: TokenKolSignal;
  top_buyers: TokenKolTopBuyer[];
}

export interface TokenDeployerInfo {
  wallet: string;
  tier: DeployerTier;
  bonding_rate: number | null;
  total_deployed: number | null;
  total_bonded: number | null;
  recent_bond_rate: number | null;
}

/**
 * Velocity windows surfaced by the API. Each metric is its own object keyed
 * by window label; window keys are sparse — only present once the token has
 * been tracked long enough for that window to be computed. Use the parent's
 * `history_age_seconds` to know which windows are available.
 *
 * Backed by mc-tracker's CONFIRMED-commitment swap stream so windows are
 * reorg-safe.
 */
export type VelocityWindowKey = "5m" | "15m" | "1h" | "2h" | "4h";
export type VelocityNumberMap = Partial<Record<VelocityWindowKey, number | null>>;
export type VelocityVolumeMap = Partial<Record<VelocityWindowKey, number>>;

export interface TokenResponseBody {
  mint: string;
  price_usd: number | null;
  price_sol: number | null;
  market_cap: number | null;
  volume_24h_usd: number | null;
  volume_24h_sol: number | null;
  trades_24h: number | null;
  last_trade_at: string | null;
  /** When the mint first appeared in our indexer (null if unknown). */
  first_seen_at?: string | null;
  /** Seconds since first_seen_at (null if unknown). */
  age_seconds?: number | null;
  is_blacklisted?: boolean;
  /** "stablecoin" | "wrapped_sol" | "lst" | "rug" | custom category when blacklisted. Null otherwise. */
  blacklist_category?: string | null;
  deployer: TokenDeployerInfo | null;
  kol_activity: TokenKolActivity;
  /** v1.7 — market-cap % change keyed by window (sparse — only windows the token has enough history for). */
  mc_change_pct?: VelocityNumberMap;
  /** v1.7 — organic (MEV-stripped) USD volume keyed by window. */
  volume_usd?: VelocityVolumeMap;
  /** v1.7 — MEV/bot volume as % of total volume keyed by window. */
  mev_volume_pct?: VelocityNumberMap;
  /** v1.7 — seconds of velocity history available for this token (capped at ~4h05m). */
  history_age_seconds?: number | null;
  /** Ratio of liquidity_usd to market_cap — a proxy for pool depth relative to token size. */
  liquidity_to_mc_ratio?: number | null;
  /** Total SOL spent by the first-20 buyers at launch. */
  launch_cohort_sol?: number | null;
  /** Count of distinct first-20 buyers (0–20). */
  launch_cohort_size?: number;
  /** Volume-weighted price over recent trades; null when there are none. */
  vwap_price_usd?: number | null;
  vwap_price_sol?: number | null;
  /** Address of the pool the headline price comes from; null when unknown. */
  primary_pool_address?: string | null;
  /** Which writer produced the selected price; null when there is no price. */
  price_source?: "mc_tracker" | "dex_stream" | null;
  /** Observation time of the selected price (the price-age anchor — not `last_trade_at`). */
  price_observed_at?: string | null;
  /** null = a price exists but its age is unknown (never a false "fresh"). */
  price_is_stale?: boolean | null;
  price_age_seconds?: number | null;
  /** Why `deployer` is null: unknown creator vs a failed lookup. */
  deployer_identity?: {
    identity_status: "resolved" | "unknown" | "lookup_failed";
    history_status: DeployerHistoryStatus | null;
    address: string | null;
    source: "deployer_tokens" | "pending_deploys" | null;
  };
  /** A token-SUPPLY burn was observed (mint supply decreased) — not LP evidence. null = unknown. */
  token_supply_burn_detected?: boolean | null;
  /** LP-burn evidence. Only "verified" means the LP was proven burnt. */
  lp_burn_status?: LpBurnStatus;
  /** Why vwap_price_usd / vwap_price_sol are null, or `ok`. A VWAP more than 1000x from the price is withheld. */
  vwap_status?: "ok" | "unavailable" | "no_price_reference" | "implausible_vs_price";
  /** Per-token data contract (on `token.batch()` items). */
  data_contract?: DataContract;
}

/** LP-burn evidence: only "verified" means proven; "unknown" is the honest default. */
export type LpBurnStatus = "verified" | "not_verified" | "unknown";
/** Creator-history label on `deployer_identity`. "unranked" tier is NOT "new". */
export type DeployerHistoryStatus = "new_in_our_index" | "limited_history" | "reputation_pending" | "established";

/** Includes accepted by `client.token.get(mint, { include })`. */
export type TokenInclude = "buyer_quality" | "deployer";

export interface TokenGetParams {
  /** Comma-separated or array: `buyer_quality` embeds the `/tokens/{mint}/buyer-quality` body, `deployer` embeds `/deployer-hunter/{deployer}` as `deployer_profile`. One call; each include keeps its own tier gate. */
  include?: TokenInclude | TokenInclude[] | string;
}

export interface TokenResponse {
  token: TokenResponseBody;
  /** Response assembly time; NOT the observation time of any field. */
  as_of?: string;
  /** Present with `include: "buyer_quality"` — the `/tokens/{mint}/buyer-quality` body. */
  buyer_quality?: AlphaBuyerQualityResponse;
  /** Present with `include: "deployer"` — the `/deployer-hunter/{wallet}` body. */
  deployer_profile?: DeployerProfileResponse;
  /** Per-include errors (a failing include never fails the request). */
  include_errors?: Record<string, { status: number; error?: string; [k: string]: unknown }>;
  /** Includes that were requested. */
  included?: string[];
  _rid?: string;
  data_contract?: DataContract;
  /** Only with `include=flow_24h` on ULTRA+. */
  flow_24h?: TokenFlow24h;
}

export interface TokenBatchResponse {
  tokens: TokenResponseBody[];
  count: number;
  as_of?: string;
  /** Fields that could not be read for this batch (null in every row, never defaults). */
  degraded_fields?: string[];
  _rid?: string;
}

// ─── /tokens (directory list) types — v1.7 ───────────────────────────────────

export type TokenListSort =
  | "mc_desc"
  | "mc_asc"
  | "last_trade_desc"
  | "liquidity_desc"
  | "cumulative_volume_desc"
  // v2.15 — momentum / trending sorts (DB-native via token_prices_trending view)
  | "mc_change_5m_desc"
  | "mc_change_1h_desc"
  | "volume_1h_desc"
  | "trending";

export type TokenPrimaryDex =
  | "pumpfun"
  | "pumpswap"
  | "raydium"
  | "meteora"
  | "orca"
  | "raydium_clmm";

export interface TokenListParams {
  // MC band
  min_mc?: number;
  max_mc?: number;
  /** Minimum liquidity_usd. Default 2000 — pass 0 to disable. */
  min_liq?: number;
  /** Only tokens with a trade within the last N hours (0.1–168). */
  active_h?: number;
  primary_dex?: TokenPrimaryDex;
  authority_revoked?: boolean;
  exclude_token2022?: boolean;
  min_lp_burnt_pct?: number;
  /** Computed (post-filter): organic-volume floor in the last 1 hour. */
  min_volume_1h_usd?: number;
  /** Computed (post-filter): MEV/bot volume ceiling as a % of total. */
  max_mev_share_pct?: number;
  /** Computed (post-filter): minimum 1h MC change %. */
  mc_change_1h_min_pct?: number;
  /** Computed (post-filter): maximum 1h MC change %. */
  mc_change_1h_max_pct?: number;
  sort?: TokenListSort;
  limit?: number;
  offset?: number;
  /** Filter by minimum liquidity_to_mc_ratio. */
  min_liq_mc_ratio?: number;
  /** Filter by maximum liquidity_to_mc_ratio. */
  max_liq_mc_ratio?: number;
  /** Token-SUPPLY burn observed (what `lp_burned` used to filter on). */
  supply_burn?: boolean;
  /** @deprecated Matches VERIFIED LP evidence only (nothing today) — use `lp_burn_status` per token or `supply_burn`. Sending it adds a `deprecations` entry. */
  lp_burned?: boolean;
  /** Filter by deployer tier. */
  deployer_tier?: "elite" | "good" | "moderate" | "rising" | "cold" | "unranked";
}

export interface TokenSummary {
  mint: string;
  symbol: string | null;
  name: string | null;
  price_usd: number | null;
  market_cap_usd: number | null;
  fdv_usd: number | null;
  liquidity_usd: number | null;
  primary_dex: string | null;
  authorities_revoked: boolean;
  lp_burnt_pct: number | null;
  is_token_2022: boolean;
  last_trade_time: string | null;
  mc_change_5m_pct: number | null;
  mc_change_1h_pct: number | null;
  organic_volume_1h_usd: number | null;
  mev_share_pct: number | null;
  /** Ratio of liquidity_usd to market_cap_usd — a proxy for pool depth. */
  liquidity_to_mc_ratio?: number | null;
  /** Deployer Hunter tier for this token's deployer wallet. */
  deployer_tier?: string | null;
  launchpad?: string | null;
  /** VERIFIED LP evidence only; null = unknown (the honest answer for nearly every token today). */
  lp_burned?: boolean | null;
  lp_burn_status?: LpBurnStatus;
  /** Burned + non-cancelable LOCKED share of the LP (0-100), from LP evidence;
   * null = unknown (never 0 for unknown). `lp_burnt_pct` stays burn-only. */
  lp_secured_pct?: number | null;
  /** `permanent` = burn and/or permanent locks only; `temporary` = only
   * time-limited locks; `mixed` = both; null = nothing secured or unknown. */
  lp_secured_basis?: "permanent" | "temporary" | "mixed" | null;
  /** Earliest end of a counted TEMPORARY LP lock (ISO); null when none.
   * Permanent locks have no date. */
  lp_locked_until?: string | null;
  /** Token-SUPPLY burn observed (not LP evidence); null = unknown. */
  token_supply_burn_detected?: boolean | null;
}

/** Disclosure for a deprecated `/tokens` parameter that was sent. */
export interface TokensDeprecation {
  param: string;
  status: "deprecated";
  /** Exactly what the parameter matches today. */
  matches: string;
  replacement: string;
}

export interface TokenListResponse {
  tokens: TokenSummary[];
  pagination: {
    limit: number;
    offset: number;
    returned: number;
    has_more: boolean;
    /** True when at least one computed filter ran in JS — page size may be < limit. */
    post_filtered: boolean;
  };
  filters: Record<string, unknown>;
  /** Present only when a deprecated parameter (today: `lp_burned`) was sent. */
  deprecations?: TokensDeprecation[];
  _rid?: string;
}

// ─── /tokens/almost-bonded types — v2.15 ─────────────────────────────────────

export type AlmostBondedSort = "velocity_desc" | "progress_desc" | "eta_asc";

export interface AlmostBondedParams {
  /** Lower bound on bonding progress %. Default 80. */
  min_progress?: number;
  /** Upper bound on bonding progress %. Default 99.99 (already-bonded excluded). */
  max_progress?: number;
  /** Minimum Δprogress/min. Tokens without a 5m-ago snapshot are dropped when set. */
  min_velocity_pct_per_min?: number;
  /** Max minutes since deploy (post-filter). */
  max_age_minutes?: number;
  /** Filter by deployer reputation tier. */
  deployer_tier?: "elite" | "good" | "moderate" | "rising" | "cold" | "unranked";
  /** Only tokens whose mint+freeze authorities are revoked. */
  authority_revoked?: boolean;
  /** Minimum liquidity_usd. */
  min_liq?: number;
  /** Sort axis. Default "velocity_desc". */
  sort?: AlmostBondedSort;
  /** Page size (1–100). Default 50. */
  limit?: number;
}

export interface AlmostBondedToken {
  mint: string;
  symbol: string | null;
  name: string | null;
  /** Launch venue: pump.fun curve or bonk/LetsBonk (Raydium LaunchLab). */
  launchpad?: "pumpfun" | "launchlab";
  /** 2026-10: where `launchpad` came from: `primary_dex`, or the token's single
   * curve pool in `token_pools` when primary_dex is unset. */
  venue_source?: "primary_dex" | "token_pools";
  /** Bonding-curve progress %, from on-chain real_token_reserves depletion. */
  progress_pct: number | null;
  /** Δprogress per minute; null until a 5m-ago snapshot exists. */
  velocity_pct_per_min: number | null;
  /** Linear projection of minutes-to-bond from current velocity; null when not measurable. */
  eta_minutes: number | null;
  /** True when |velocity| is below the stall threshold; null when velocity is unknown. */
  stalled: boolean | null;
  real_sol_reserves: number | null;
  market_cap_usd: number | null;
  liquidity_usd: number | null;
  authorities_revoked: boolean;
  deployer_tier: string | null;
  age_minutes: number | null;
}

export interface AlmostBondedResponse {
  tokens: AlmostBondedToken[];
  filters: Record<string, unknown>;
  returned: number;
  note: string;
  _rid?: string;
}

// ─── /me types — v1.7 ────────────────────────────────────────────────────────

export type ApiTier = "BASIC" | "TRADER" | "PRO" | "ULTRA" | "BUSINESS" | "ENTERPRISE";

export interface MeQuotaWindow {
  limit: number;
  used: number;
  remaining: number;
}

export interface MeResponse {
  subscriber: string;
  tier: ApiTier;
  tier_label: string;
  subscription: {
    status: string;
    billing_cycle: "monthly" | "annual";
    current_period_end: string | null;
    started_at: string;
  } | null;
  quota: {
    daily: MeQuotaWindow & { resets_at: string };
    burst: MeQuotaWindow & { window_seconds: number };
  };
  features: {
    webhooks: { limit: number; used: number };
    ws_connections: { limit: number };
    dex_connections: { limit: number };
    copytrade_wallets: { limit: number; used: number };
    copytrade_rules: { limit: number; used: number };
    coordination_rules: { limit: number; used: number };
    first_touch_subscriptions: { limit: number; used: number };
    wallet_tracker_watchlist: { used: number };
  };
  _rid?: string;
}

// ─── Wallet Tracker types ─────────────────────────────────────────────────────

export type WalletTrackerEventType = "swap" | "transfer";
export type WalletTrackerAction = "buy" | "sell" | "transfer_in" | "transfer_out";
export type WalletTrackerSummaryPeriod = "24h" | "7d" | "30d";

export interface WatchlistAddParams {
  /** Solana wallet address to track. */
  wallet_address: string;
  /** Optional human-readable label. */
  label?: string;
}

export interface WatchlistUpdateParams {
  /** New label for the wallet, or null to clear it. */
  label: string | null;
}

export interface WalletEntry {
  wallet_address: string;
  label: string | null;
  added_at: string;
}

/** POST /wallet-tracker/watchlist (201) — the inserted row under `wallet`. */
export interface WatchlistAddResponse {
  wallet: WalletEntry;
  _rid?: string;
}

/** PATCH /wallet-tracker/watchlist/{address} — the updated row under `wallet`. */
export interface WatchlistUpdateResponse {
  wallet: WalletEntry;
  _rid?: string;
}

export interface WatchlistResponse {
  wallets: WalletEntry[];
  count: number;
  limit: number;
  remaining: number;
  _rid?: string;
}

export interface WalletTrackerEvent {
  wallet_address: string;
  label: string | null;
  event_type: WalletTrackerEventType;
  /** `buy` / `sell` on swaps, `null` on transfers. */
  action: WalletTrackerAction | null;
  /** Unix seconds on the tracker's INGEST clock, not chain time. Use `slot` for chain order. */
  block_time: number;
  /** On-chain slot; null on rows written before slot tracking existed. */
  slot: number | null;
  /** true when the row arrived through a replay (reconnect/restart recovery), not live delivery. */
  replayed: boolean;
  /** ISO 8601 form of `block_time` (ingest time). */
  ingested_at: string;
  /** Alias of `ingested_at`, kept for older consumers. It never meant chain time. */
  timestamp: string;
  token_mint: string | null;
  token_symbol: string | null;
  token_name: string | null;
  sol_amount: number | null;
  token_amount: number | null;
  /** Present only when a counterparty was matched. */
  counterparty?: string | null;
  /** Transaction signature — BASIC tier: null. */
  tx_signature: string | null;
  /** @deprecated Never sent by the API. */
  id?: string;
  /** @deprecated Never sent by the API — use `ingested_at`. */
  block_time_iso?: string;
  /** @deprecated Never sent by the API. */
  price_per_token_sol?: number | null;
  /** @deprecated Never sent by the API. */
  program?: string | null;
}

export interface WalletTrackerTradesParams {
  /** Filter by specific wallet address. */
  wallet?: string;
  /** Filter by action type. */
  action?: WalletTrackerAction;
  /** Filter by event type. */
  event_type?: WalletTrackerEventType;
  /** Max results (1–200). Default: 50. */
  limit?: number;
  /** Cursor for pagination: block_time of the last item from the previous page (`next_cursor`). */
  before?: number;
  /** Slot cursor (`next_cursor_slot`) — used with `order: "slot"`. */
  before_slot?: number;
  /** Page ordering column. */
  order?: "slot" | "block_time";
}

export interface WalletTrackerTradesResponse {
  events: WalletTrackerEvent[];
  count: number;
  /** Which column this page was ordered by. */
  ordered_by: "slot" | "block_time";
  /** `block_time` cursor for the next page (`before`); null on the last page. */
  next_cursor: number | null;
  /** Slot cursor for the next page (`before_slot`); null on the last page or on a page of pre-slot rows. */
  next_cursor_slot: number | null;
  _rid?: string;
}

export interface WalletTrackerWalletStats {
  wallet_address: string;
  label: string | null;
  swap_count: number;
  buys: number;
  sells: number;
  sol_bought: number;
  sol_sold: number;
  last_event_at: string | null;
}

export interface WalletTrackerSummaryParams {
  /** Time window for stats. Default: "7d". */
  period?: WalletTrackerSummaryPeriod;
  /** Filter to a specific wallet address. */
  wallet?: string;
}

export interface WalletTrackerSummaryResponse {
  wallets: WalletTrackerWalletStats[];
  period: string;
}

/** DELETE /wallet-tracker/watchlist/{address} — echoes the removed address. */
export interface WalletTrackerDeleteResponse {
  removed: string;
  _rid?: string;
}

// ─── Tools types ─────────────────────────────────────────────────────────────

export interface ToolsSearchParams {
  /** Full-text search query. */
  q?: string;
  /** Category slug filter. */
  category?: string;
  /** Max results (1–50). Default: 20. */
  limit?: number;
}

export interface Tool {
  name: string;
  slug: string;
  tagline: string;
  website_url: string;
  logo_url?: string | null;
  categories: string[];
  pricing_model?: string | null;
  average_rating?: number | null;
  review_count?: number | null;
  health_score?: number | null;
  url?: string | null;
}

export interface ToolsSearchResponse {
  tools: Tool[];
  count: number;
  _rid?: string;
}

// ─── Streaming types ────────────────────────────────────────────────────────

export interface StreamToken {
  /** Only present when ShredPrism is active and the subscriber is ULTRA/BUSINESS/ENTERPRISE. */
  early_ws_url?: string;
  early_stream?: {
    channels: "early:deploys"[];
    subscribe_example: { type: "subscribe"; channels: "early:deploys"[] };
    execution_status: "unknown";
    note: string;
  };
  token: string;
  /** Always `null` since 2026-08-27 — stream tokens never expire. Kept for wire compatibility; do not schedule refreshes on it. */
  expires_at: string | null;
  /** Always `null` since 2026-08-27 — the server never rotates a token on its own. Kept for wire compatibility. */
  next_refresh_at?: string | null;
  /** `true` when this call replaced your previous token (`rotate: true`); the old value keeps working for 60 s. */
  rotated?: boolean;
  /** Human-readable lifetime statement ("This token does not expire. …"). */
  lifetime?: string;
  ws_url: string;
  /** DEX trade stream URL — only present for Ultra tier subscribers */
  dex_ws_url?: string | null;
  usage: string;
  subscribe_example?: { type: "subscribe"; channels: string[] };
  /** The full registry of subscribable channel names. */
  channels?: string[];
  /** token:prices requires filters.mints (1..mint_cap). */
  token_prices?: { subscribe_example: Record<string, unknown>; mint_cap: number | null; note: string };
  /** rhc:token_prices requires filters.addresses (1..address_cap, per connection across named subscriptions). */
  rhc_token_prices?: { subscribe_example: Record<string, unknown>; address_cap: number | null; coalesce_ms: number; note: string };
  /** Named subscriptions: several channel + filter sets on one socket. */
  named_subscriptions?: { subscribe_example: Record<string, unknown>; max_per_connection: number | null; note: string };
  _rid?: string;
}

/** A live WebSocket session for your API key (as returned by
 * `client.stream.sessions()`). */
export interface StreamSession {
  id: string;
  /** Which streaming service the socket is connected to. */
  service: "ws-streaming" | "dex-stream";
  tier: string;
  channels: string[];
  /** ISO-8601 connect time. */
  connected_at: string;
  remote_ip: string | null;
  messages_sent: number;
}

export interface StreamSessionsResponse {
  sessions: StreamSession[];
  count: number;
  _rid?: string;
}

/** Result of evicting a live session via `client.stream.deleteSession(id)`. */
export interface StreamSessionEvictResponse {
  evicted: true;
  id: string;
  _rid?: string;
}

// ─── Webhook types ──────────────────────────────────────────────────────────

/** Event types a webhook can subscribe to (`VALID_EVENTS`). Every event is PRO+. */
export type WebhookEvent =
  | "kol:trade"
  | "kol:coordination"
  | "deployer:alert"
  | "deployer:bond"
  | "wallet_tracker:event"
  | "sniper:deploy"
  | "rhc:kol_trade"
  | "token:surge"
  | "token:revival";

export type WebhookConditionOp = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "in" | "contains";

/** Custom filter condition — ULTRA/BUSINESS only (PRO gets 403). Max 10 per webhook. */
export interface WebhookCondition {
  field: string;
  op: WebhookConditionOp;
  value: string | number | boolean | Array<string | number>;
}

/** Delivery filters. Named filters are validated against the subscribed `events` (400 when one does not apply). */
export interface WebhookFilters {
  min_sol?: number;
  action?: "buy" | "sell";
  kol_name?: string;
  deployer_tier?: string[];
  min_kols?: number;
  /** token:surge / token:revival */
  kinds?: Array<"surge" | "revival">;
  tiers?: Array<"early" | "strong" | "breakout">;
  launchpads?: string[];
  exclude_flags?: string[];
  min_mc_usd?: number;
  max_mc_usd?: number;
  /** ULTRA/BUSINESS only. */
  conditions?: WebhookCondition[];
}

export interface WebhookCreateParams {
  /** Must be https://. */
  url: string;
  events: WebhookEvent[];
  filters?: WebhookFilters;
}

export interface WebhookUpdateParams {
  url?: string;
  events?: WebhookEvent[];
  filters?: WebhookFilters;
  /** Pause (false) or resume (true). Resuming resets `consecutive_failures`. */
  is_active?: boolean;
}

export interface WebhookDeliverySummary {
  total_24h: number;
  success_24h: number;
  failed_24h: number;
  /** Percent, one decimal; 100 when there were no deliveries. */
  success_rate: number;
}

export interface Webhook {
  id: number;
  url: string;
  events: WebhookEvent[];
  filters: WebhookFilters | null;
  is_active: boolean;
  created_at: string;
  /** On list / get. */
  last_delivered_at?: string | null;
  /** On list / get. */
  consecutive_failures?: number;
  /** On list only. */
  delivery_summary?: WebhookDeliverySummary;
}

export interface WebhookListResponse {
  webhooks: Webhook[];
  _rid?: string;
}

/** POST /webhooks (201) — the only response that carries `secret`. */
export interface WebhookCreateResponse {
  webhook: Webhook & { secret: string };
  note: string;
  _rid?: string;
}

export interface WebhookDelivery {
  event_type: string;
  status_code: number | null;
  response_time_ms: number | null;
  delivered_at: string;
  error: string | null;
}

/** GET /webhooks/{id} */
export interface WebhookGetResponse {
  webhook: Webhook;
  recent_deliveries: WebhookDelivery[];
  _rid?: string;
}

/** PATCH /webhooks/{id} */
export interface WebhookUpdateResponse {
  webhook: Pick<Webhook, "id" | "url" | "events" | "filters" | "is_active"> & { updated_at: string };
  _rid?: string;
}

export interface WebhookDeleteResponse {
  deleted: boolean;
  _rid?: string;
}

/** POST /webhooks/test */
export interface WebhookTestResponse {
  success: boolean;
  status_code?: number | null;
  response_time_ms: number;
  /** The event type that was sampled. */
  event?: string;
  /** Present when the delivery failed. */
  error?: string;
  _rid?: string;
}

// ─── Contract-parity additions (unreleased) ──────────────────────────────────

/** `client.kol.wallets()` params — `GET /kol/wallets`. */
export interface KolWalletsParams {
  /** 1–500, default 200. */
  limit?: number;
  /** 0–5000, default 0. */
  offset?: number;
  /** Default "true". Inactive wallets are kept for history but produce no new trades. */
  active?: "true" | "false" | "all" | boolean;
  /** Case-insensitive substring match on the KOL name (≤ 40 chars). */
  q?: string;
  /** Exact strategy_tag filter. */
  strategy?: string;
}

/** One tracked KOL on `GET /kol/wallets` (roster only — performance lives in `/kol/leaderboard`). */
export interface KolRosterWallet {
  wallet_address: string;
  name: string | null;
  twitter_url: string | null;
  avatar_url: string | null;
  strategy_tag: string | null;
  twitter_followers: number | null;
  /** MadeOnSol users following this KOL. */
  follow_count: number;
  is_active: boolean;
  tracked_since: string | null;
}

export interface KolWalletsResponse {
  wallets: KolRosterWallet[];
  count: number;
  /** Total matching the filters (for paging). */
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
  /** Echo of the applied filters. */
  filters?: { active: string; q: string | null; strategy: string | null };
  note?: string;
  _rid?: string;
}

/** `client.token.search()` params — `GET /tokens/search`. */
export interface TokenSearchParams {
  /** Ticker or name fragment (1–64 chars). 1 char = exact symbol only; 2+ symbol prefix; 3+ name prefix; 4+ fuzzy. */
  q: string;
  /** 1–50, default 10. */
  limit?: number;
}

export interface TokenSearchResult {
  mint: string;
  symbol: string | null;
  name: string | null;
  match: "symbol_exact" | "symbol_prefix" | "name_prefix" | "fuzzy";
  market_cap_usd: number | null;
  liquidity_usd: number | null;
  primary_dex: string | null;
  last_trade_at: string | null;
  image_url?: string | null;
  twitter?: string | null;
  website?: string | null;
}

export interface TokenSearchResponse {
  q: string;
  count: number;
  results: TokenSearchResult[];
  /** Present when q is a blue-chip ticker (results are namesakes) or when nothing matched. */
  note?: string;
  _rid?: string;
}

/** `client.manifests()` params — `GET /manifests`. */
export interface ManifestsParams {
  /** One dataset's history (newest first), e.g. "token_trades", "kol_trades". Pattern ^[a-z0-9_]{1,64}$. */
  dataset?: string;
  /** History depth when `dataset` is set: 1–365, default 30. */
  limit?: number;
}

/** One nightly as-of manifest for a dataset. Cite `fingerprint` to name the exact dataset state. */
export interface DatasetManifest {
  dataset: string;
  /** Night the manifest was measured on the streaming replica. */
  data_as_of: string;
  produced_at: string;
  producer: string;
  ts_column: string;
  rows_24h: number;
  min_ts: string | null;
  max_ts: string | null;
  /** Planner estimate (partitions summed), not an exact count. */
  row_count_estimate: number;
  /** md5 of the column:type list — a change means the shape of the data changed. */
  schema_hash: string;
  /** md5(dataset|max_ts|rows_24h|estimate). */
  fingerprint: string;
}

export interface ManifestsResponse {
  manifests: DatasetManifest[];
  count: number;
  dataset: string | null;
  methodology_version: string;
  note: string;
  _rid?: string;
}

/** Signal names served by the Signal Scorecard. */
export type SignalName = "dump_cluster_count" | "runner_rate" | "recycled_early_buyer_count" | "coordination_count" | "scout_first_touch";

/** `GET /signals` — the Signal Scorecard catalog. */
export interface SignalsCatalogResponse {
  name: string;
  description: string;
  signals: { name: SignalName | string; methodology: string; performance_endpoint: string }[];
  docs: string;
  _rid?: string;
}

export interface SignalPerformanceBucket {
  bucket: string;
  hit_rate: number | null;
  base_rate: number | null;
  lift: number | null;
  sample_n: number | null;
}

/** `GET /signals/{name}/performance`. Before the first computation the body is only `{ signal, buckets: [], note }`. */
export interface SignalPerformanceResponse {
  signal: string;
  buckets: SignalPerformanceBucket[];
  /** Present (with empty buckets) only when no performance data has been computed yet. */
  note?: string | null;
  metric_type?: string;
  outcome?: string;
  window_days?: number;
  base_rate?: number | null;
  test_from?: string | null;
  test_to?: string | null;
  as_of?: string;
  methodology?: string;
  /** Only with `history: true` — one entry per snapshot, newest first, ≤ 90. */
  history?: { as_of: string; buckets: { bucket: string; hit_rate: number | null; lift: number | null; sample_n: number | null }[] }[] | null;
  _rid?: string;
}

/** `client.wallet.flags()` params — `GET /wallet/{address}/flags`. */
export interface WalletFlagsParams {
  /** ISO-8601 with offset. Default: now. */
  as_of?: string;
  /** Include the change series (newest first, ≤ 200 rows). */
  history?: boolean;
}

export type WalletFlagSource = "deployer" | "alpha" | "dump_cluster" | "kol" | "sniper" | "bundler";

/** A source's latest snapshot at or before `as_of`, plus `snapshot_at` / `active` / `carried`. Other keys depend on the source. */
export interface WalletFlagSnapshot {
  snapshot_at: string;
  /** false = a membership source whose latest row says the wallet dropped out. */
  active: boolean;
  /** true = recorded before `as_of` and unchanged by then. */
  carried: boolean;
  [key: string]: unknown;
}

export interface WalletFlagsResponse {
  wallet: string;
  as_of: string;
  /** Sources with a snapshot at or before `as_of` whose latest state is still active. */
  flagged: WalletFlagSource[];
  /** One key per source; null = no snapshot at or before `as_of` (we had nothing on the wallet then). */
  sources: Record<WalletFlagSource, WalletFlagSnapshot | null>;
  /** Only with `history: true`. */
  history?: { source: string; flags: Record<string, unknown>; snapshot_at: string }[];
  /** Funding evidence block, when that feature is on for your tier. Typed in full by `client.wallet.funding()`. */
  funding?: Record<string, unknown>;
  note: string;
  _rid?: string;
}

/** `client.wallet.batchTrades()` params — `POST /wallet/batch/trades`. */
export interface WalletBatchTradesParams {
  /** 1–50 base58 wallet addresses. */
  wallets: string[];
  /** Unix seconds; only trades strictly after this. Default: 90 days ago (cannot reach further back). */
  since?: number;
  /** 1–100, default 20. */
  limit_per_wallet?: number;
  action?: "buy" | "sell";
}

export interface WalletBatchTrade {
  tx_signature: string;
  token_mint: string;
  action: "buy" | "sell";
  sol_amount: number;
  token_amount: number;
  /** This trade's executed price (sol_amount / token_amount). */
  price_sol: number | null;
  price_usd: number | null;
  /** Canonical pool price sampled near this trade's slot. */
  market_price_sol: number | null;
  market_price_usd: number | null;
  block_time: number;
  traded_at: string;
}

export interface WalletBatchTradesResponse {
  wallets: { wallet: string; count: number; trades: WalletBatchTrade[] }[];
  since: number;
  /** Newest block_time seen — pass back as `since` on the next poll. */
  next_since: number;
  limit_per_wallet: number;
  coverage: { history_start_days: number; scope: string; note: string };
  _rid?: string;
}

/** One wallet on `POST /wallet-list/score`. */
export interface WalletListScoreEntry {
  address: string;
  status: "scored" | "no_trades" | "not_computed";
  /** 0–100; null when there are no closed positions to score. */
  score: number | null;
  /** Same shape as `client.wallet.pnl()`'s `summary`; null unless status is "scored". */
  pnl: WalletPnlSummary | null;
  reputation?: {
    is_sniper: boolean;
    is_bundler: boolean;
    is_dumper: boolean;
    is_kol: boolean;
    kol_name: string | null;
    bot_confidence: BotConfidence | null;
  };
  cache_hit?: boolean | null;
  computed_at?: string | null;
  /** Seconds since computed_at. */
  cache_age_seconds?: number | null;
  /** Present only when status is "not_computed". */
  message?: string;
}

export interface WalletListScoreResponse {
  wallets: WalletListScoreEntry[];
  count: number;
  scored: number;
  cached: number;
  computed_now: number;
  no_trades: number;
  not_computed: number;
  max_wallets: number;
  max_live_compute: number;
  score_methodology: string;
  as_of: string;
  _rid?: string;
}

/** `client.wallet.funding()` params — `GET /wallet/{address}/funding`. */
export interface WalletFundingParams {
  /** Shared funders per page: 1–20, default 10. */
  limit?: number;
  /** 0–100, default 0. */
  offset?: number;
}

/** Aggregated transfers of one asset from a funder to a wallet. Amounts are raw base-unit STRINGS (u64/u256-safe). */
export interface FundingTransferLink {
  asset: string;
  symbol: string | null;
  decimals: number | null;
  /** Raw base units, as a decimal string. */
  amount_raw: string;
  /** Human amount as a decimal string; null when decimals are unknown. */
  amount: string | null;
  transfer_count: number;
  first_seen: string;
  last_seen: string;
  transactions: { tx: string; explorer_url: string }[];
}

/** An address that funded this wallet AND other tracked wallets. */
export interface SharedFunder {
  funder: string;
  funder_explorer_url: string;
  funder_label: { label: string; category: string; verified: boolean } | null;
  /** Known exchange/service: common funding, not a connection signal. */
  service_funder: boolean;
  to_this_wallet: FundingTransferLink[];
  connected_wallets: { address: string; explorer_url: string; tracked_as: string[]; transfers: FundingTransferLink[] }[];
}

export type FundingStatus = "ok" | "partial_coverage" | "not_tracked" | "collection_disabled" | "collection_stale" | "not_started";

/**
 * `GET /wallet/{address}/funding` (PRO+). Evidence of a funding connection — not
 * proof of common ownership. Forward-looking coverage from monitoring start;
 * SOL-only on Solana. A 503 `feature_disabled` / `funding_data_unavailable` is
 * never an empty result.
 */
export interface WalletFundingResponse {
  chain: string;
  /** CAIP-2 chain id, e.g. "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp". */
  chain_id: string;
  native_asset: string;
  address: string;
  status: FundingStatus;
  summary: string;
  shared_funders: SharedFunder[];
  pagination: { limit: number; offset: number; total: number; has_more: boolean };
  /** Collection state needed to read an empty answer (monitoring start, heartbeat, tracked intervals, known gaps…). */
  coverage: {
    collection_enabled: boolean;
    mode: string;
    heartbeat_at: string | null;
    collector_current: boolean;
    monitoring_started_at: string | null;
    last_committed_position: string | null;
    last_committed_at: string | null;
    tracked_intervals: { source: string; tracked_since: string; tracked_until: string | null }[];
    known_gaps: Record<string, unknown>[];
    supported_transfer_types: string[];
    unsupported_transfer_types: string[];
    recovery: string | null;
    history: string;
    [key: string]: unknown;
  };
  /**
   * "Where was this wallet funded from?" — direct funding facts (PRO). Absent
   * when that read degraded. Loosely typed: its fact objects carry a
   * `relationships` block (cross-wallet counts) only for ULTRA+ keys; it is
   * redacted below ULTRA.
   */
  direct_funding?: { observed: boolean; [key: string]: unknown };
  /** 2026-10: what the funding collector can see for THIS address.
   * `not_tracked` = no evidence is collected for it at all. */
  wallet_coverage?: WalletFundingCoverage;
  disclaimer: string;
  _rid?: string;
}

/** Per-address funding collector coverage (`wallet_coverage`). */
export interface WalletFundingCoverage {
  /** `internal_transfers_not_visible` only occurs on Robinhood Chain. */
  state: "tracked" | "not_tracked" | "internal_transfers_not_visible";
  currently_tracked: boolean;
  ever_tracked: boolean;
  /** Robinhood Chain only; always null on Solana. */
  address_kind: "eoa" | "eoa_7702" | "contract" | "unknown" | null;
  /** Solana: `spl_token_transfers_not_visible`. */
  limitations: Array<"spl_token_transfers_not_visible" | "internal_eth_transfers_not_visible" | "erc20_only_eth_weth_usdg_classified_as_funding">;
}

// ─── Client config ────────────────────────────────────────────────────────────

export interface MadeOnSolConfig {
  /**
   * MadeOnSol API key (starts with `msk_`).
   * Get a free key at https://madeonsol.com/pricing
   */
  apiKey: string;
}

// ─── Internal helpers ────────────────────────────────────────────────────────

function buildUrl(baseUrl: string, path: string, params?: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(`${baseUrl}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

// ─── KOL namespace ───────────────────────────────────────────────────────────

/**
 * `data_contract`: which data state an answer reflects. `source_as_of` is the
 * newest source observation behind the answer, `ingest_watermark` how far our
 * writer has committed; each comes with an evidence class (never guessed).
 */
export interface DataContract {
  version?: "sol-token-trades.v1" | "rhc-trades.v1" | "sol-holders.v1" | "rhc-holders.v1" | "sol-wallet-pnl.v1" | "rhc-wallet-pnl.v1" | "sol-kol-feed.v1" | "sol-token.v1" | "sol-deployer.v1" | (string & {});
  /** When this block was assembled (ISO 8601). */
  assembled_at?: string;
  source_as_of?: string | null;
  source_as_of_evidence?: "verified" | "inferred" | "unknown";
  source_as_of_basis?: string;
  source_cursor?: { position?: number; unit?: "slot" | "block" } | null;
  ingest_watermark?: DataContractIngestWatermark | null;
  ingest_watermark_status?: "measured" | "stale" | "unmeasured" | "not_applicable";
  ingest_watermark_evidence?: "verified" | "inferred" | "unknown";
  ingest_note?: string;
  method?: { name?: string; version?: string | null };
  coverage?: {
    price_source?: string | null;
    price_age_seconds?: number | null;
    price_is_stale?: boolean | null;
    last_trade_at?: string | null;
    data_status?: Record<string, unknown> | null;
    see?: string[];
  };
  evidence?: { price?: "verified" | "inferred" | "unknown" };
}

/** Writer checkpoint behind `DataContract.ingest_watermark`. */
export interface DataContractIngestWatermark {
  source?: "signal_recovery_checkpoints" | "rhc_holder_fold" | "holder_index" | (string & {});
  collector?: string;
  stream?: string;
  position?: number;
  position_unit?: "slot" | "block";
  position_time?: string | null;
  recorded_at?: string | null;
  recorded_age_seconds?: number | null;
  semantics?: string;
  fresh_within_seconds?: number;
  writer_state?: {
    head_block?: number | null;
    lag_blocks?: number | null;
    binding?: string | null;
    open_loss_owed_ranges?: number | null;
    lowest_open_loss_owed_block?: number | null;
  } | null;
}

/** Why a figure is missing from a PnL answer. Empty array = complete. */
export type PnlIncompleteReason = "proceeds_unattributed" | "unknown_consideration" | "missing_cost_basis" | "time_budget" | "scope_recent" | (string & {});

/** Win-rate status (KOL compare / leaderboard). Null win rate unless `available` or `partial`. */
export type KolWinrateStatus = "available" | "partial" | "insufficient_sample" | "no_known_positions" | "no_closed_positions" | "unavailable" | (string & {});

/** `flow_24h` on `GET /token/{mint}?include=flow_24h` (ULTRA+): 24 h organic buy/sell split from the 1-minute candle tape. */
export interface TokenFlow24h {
  status?: "ok" | "no_candles" | "incomplete" | "unavailable";
  source?: "candle_tape_1m";
  window_from?: string;
  window_to?: string;
  buy_volume_usd?: number | null;
  sell_volume_usd?: number | null;
  net_flow_usd?: number | null;
  /** MEV volume, separate and not side-split. */
  mev_volume_usd?: number | null;
  buys?: number | null;
  sells?: number | null;
  candle_hours?: number;
}

/** `upgrade_hint`: present only when your tier withheld rows the next tier would disclose. */
export interface UpgradeHint {
  feature: string;
  tier: "ULTRA" | "BUSINESS";
  note: string;
  checkout: string;
}

/** `strict_bundle` on `GET /tokens/{mint}/bundle-share`: how the strict, proven-lower-bound measure was computed. */
export interface StrictBundle {
  definition?: "launch_bundle_plus_same_transaction_buyers";
  basis?: "proven_lower_bound";
  funding_evidence_since?: string;
  status?: "ok" | "unavailable" | "timeout" | "error" | "not_supported";
  complete?: boolean;
  incomplete_reason?: string | null;
  wallets?: {
    total?: number | null;
    launch_cohort_wallets?: number | null;
    linked_cluster_wallets?: number | null;
    verified?: number | null;
    holding?: number | null;
  };
  evidence?: {
    same_transaction_wallets?: number;
    identical_amount_wallets?: number | null;
    funding_link_wallets?: number | null;
  } | null;
  funding_context?: { strict_wallets_with_funding_link_to_strict?: number; funding_evidence_since?: string } | null;
  /** Raw token units as a decimal string. */
  tokens_held_raw?: string | null;
  /** RATIO in [0, 1]. */
  held_pct_of_supply?: number | null;
  note?: string;
}

/** `wallet_set` on `GET /tokens/{mint}/bundle-share`: where the bundle wallet set came from. */
export interface BundleWalletSet {
  source?: "token_bundle_wallet_set" | "token_bundle_clusters";
  wallet_cap?: number | null;
  incomplete_reason?: "clusters_truncated" | "cluster_wallets_truncated" | "wallet_set_truncated" | null;
  active_slots?: number | null;
}

/** `committed` on `GET /tokens/{mint}/trades?order=committed`: the bounds of this page. */
export interface TokenTradesCommitted {
  horizon_at?: string | null;
  horizon_lag_ms?: number | null;
  horizon_reason?: "settle" | "open_writer" | "coverage_unknown";
  horizon_detail?: string | null;
  status?: "ok" | "stalled" | "horizon_unavailable";
  settle_s?: number;
  lookback_s?: number;
  max_catchup_s?: number;
  block_time_from?: number;
  late_threshold_ms?: number;
  dedupe_key?: string;
  note?: string;
}

/** Signal products in the signal inbox. */
export type SignalInboxProduct = "coordination" | "copytrade" | "rhc_coordination" | "rhc_copytrade";

/** Query for `signalInbox()`. */
export interface SignalInboxParams {
  /** Comma list (or array) of products (default all four). The ack scope is this set. */
  products?: SignalInboxProduct[] | string;
  /** `next_cursor` of a previous page (bound to its product set), or the literal `"acked"` to resume from your acknowledged position. */
  cursor?: string;
  /** ISO 8601 start without a cursor (default 7 days ago). Not combinable with `cursor`. */
  since?: string;
  /** 1-500 (default 100). */
  limit?: number;
}

/** One signal in the inbox. Deduplicate on `delivery_id` (delivery is at least once). */
export interface SignalInboxItem {
  /** `<product>:<id>`; the same key as on the WS frame and the webhook (body + X-MadeOnSol-Delivery-Id). */
  delivery_id: string;
  /** Numeric signal row id, as on the WS frame. */
  signal_id: number;
  product: SignalInboxProduct;
  /** UTC, microsecond precision. */
  fired_at: string;
  /** Coordination products: the rule id. */
  rule_id?: string;
  /** Copy-trade products: the subscription id. */
  subscription_id?: string;
  /** Server-side push result (WS write or webhook 2xx), never proof that your client received it. */
  delivery?: {
    pushed?: boolean;
    push_error?: "ws_not_connected" | "ws_not_subscribed" | "ws_replay_dropped" | "ws_failed" | "webhook_no_secret" | "webhook_failed" | null;
  };
  /** The signal row's own fields (same as the WS frame / webhook payload). */
  data?: Record<string, unknown>;
}

/** `GET /signals/inbox` (PRO+). */
export interface SignalInboxResponse {
  products: SignalInboxProduct[];
  scope: string;
  signals: SignalInboxItem[];
  next_cursor: string | null;
  /** Exact: true only when another row exists after this page. */
  has_more: boolean;
  acked_cursor: string | null;
  /** Per product (coordination 30, copytrade 7, rhc_coordination 30, rhc_copytrade 7 days). */
  retention_days?: Record<string, number | null>;
  retained_from?: string | null;
  /** The window starts before what a selected product still keeps: older signals may have been pruned. */
  start_before_retention?: boolean;
}

/** Body for `ackSignalInbox()`. */
export interface SignalInboxAckParams {
  /** A `next_cursor` from `signalInbox()`. */
  cursor: string;
  /** Optional. The scope is the cursor's own product set; a different set is refused. */
  products?: SignalInboxProduct[];
}

/** `POST /signals/inbox/ack` (PRO+). Monotonic: an older or equal cursor changes nothing (`advanced: false`). */
export interface SignalInboxAckResponse {
  scope: string;
  advanced: boolean;
  /** Signals newly covered by this call. */
  acked_now: number;
  acked_cursor: string | null;
}

/** Why an insider-flow figure is null (never 0). */
export type InsiderFlowNullReason =
  | "unpriced_trades" | "firehose_gap" | "gap_state_unverified" | "not_captured" | "capture_unverified"
  | "no_buy_volume" | "buy_volume_incomplete" | "liquidity_unknown" | "liquidity_stale" | "sol_price_unavailable"
  | (string & {});

/** One cohort (or the deduplicated `insiders` union) inside one insider-flow window. */
export interface InsiderFlowCohortFlow {
  wallets_trading: number | null;
  wallets_selling: number | null;
  buy_trades: number | null;
  sell_trades: number | null;
  /** Proven SOL spent on buys (unpriced trades excluded, counted in `unpriced_trades`). */
  buy_sol: number | null;
  /** Proven SOL received from sells. */
  sell_sol: number | null;
  /** Tokens sold (UI units). */
  sell_tokens: number | null;
  unpriced_trades: number | null;
  amounts: "complete" | "partial" | null;
  /** sell_sol - buy_sol. Positive = net selling. Null when amounts are partial or the window overlaps a capture gap. */
  net_sell_sol: number | null;
  net_sell_usd: number | null;
  /** PERCENT of every proven buy in the window. */
  net_sell_pct_of_buy_volume: number | null;
  /** PERCENT of the token's liquidity_usd. */
  net_sell_pct_of_liquidity: number | null;
  null_reasons?: Record<string, InsiderFlowNullReason>;
}

/** One insider-flow window (`5m` or `15m`), ending at `as_of`. */
export interface InsiderFlowWindow {
  from: string;
  to: string;
  seconds: number;
  status: "ok" | "no_trades" | "gap_overlap" | "gap_unverified" | "not_captured" | "capture_unverified";
  /** Every stored trade of the token in the window. */
  market: { buy_trades: number | null; sell_trades: number | null; buy_sol: number | null; sell_sol: number | null; unpriced_trades: number | null };
  /** Each wallet counted once, even when it sits in several cohorts. */
  insiders: InsiderFlowCohortFlow;
  /** Per cohort; a wallet can appear in several, so these can add up to more than `insiders`. */
  by_cohort: { creator?: InsiderFlowCohortFlow; early_buyers?: InsiderFlowCohortFlow; bundlers?: InsiderFlowCohortFlow; kols?: InsiderFlowCohortFlow };
}

/** `GET /tokens/{mint}/insider-flow` (PRO+, cached 15 s): net SOL selling by creator, early buyers, bundlers and KOLs. */
export interface TokenInsiderFlowResponse {
  mint: string;
  as_of: string;
  rule_version: string;
  /** Windows are measured on our ingest clock. */
  time_basis: "ingest_clock";
  /** Keys `5m` and `15m`. */
  windows: Record<string, InsiderFlowWindow>;
  cohorts: {
    creator?: { status: "known" | "platform_signer" | "not_recorded"; wallet: string | null };
    early_buyers?: { status: "recorded" | "not_recorded"; wallets: number };
    /** `not_measured` = launched before bundle detection started (2026-10-15 14:46 UTC). */
    bundlers?: { status: "detected" | "none_detected" | "not_measured"; wallets: number };
    kols?: { status: "matched_on_trades"; note?: string };
  };
  /** Per window `{ status: no_known_gap | gap_overlap | not_verified, overlapping }` plus `capture`. */
  completeness: Record<string, unknown>;
  liquidity: { liquidity_usd: number | null; updated_at: string | null; status: "ok" | "unknown" | "stale" | "no_primary_pool" };
  sol_usd: { price: number | null; source?: string; status: "ok" | "unavailable" };
  coverage?: TradeCoverage;
  note?: string;
}

/** One early-buyer token on `GET /alpha/{wallet}`. */
export interface AlphaWalletToken {
  token_mint: string;
  rank: number | null;
  /** Null = unknown (see `first_buy_sol_status`), never 0. */
  first_buy_sol: number | null;
  first_buy_sol_status?: "measured" | "unknown_consideration";
  first_buy_at: string | null;
  /** Null = unknown, never 0. */
  total_sol_bought: number | null;
  total_sol_sold: number;
  /** Null = realization unknown (an unattributed sell), never 0. */
  realized_pnl_sol: number | null;
  buy_count: number;
  sell_count: number;
  result: "win" | "loss" | "open" | "unknown" | (string & {});
}

class KolClient {
  constructor(private readonly _fetch: <T>(url: string) => Promise<T>, private readonly _baseUrl: string) {}

  /**
   * Live feed of KOL trades.
   * @param params Optional filters: limit (1–100), action, kol wallet.
   */
  feed(params?: KolFeedParams): Promise<KolFeedResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/feed", params as Record<string, string | number | undefined>));
  }

  /**
   * KOL PnL leaderboard.
   * @param params Optional period filter ("today" | "7d" | "30d" | "90d" | "180d").
   * KOL trade data is retained for 180 days; the 90d/180d windows fill up over time.
   */
  leaderboard(params?: KolLeaderboardParams): Promise<KolLeaderboardResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/leaderboard", params as Record<string, string | undefined>));
  }

  /**
   * Full profile for a single KOL wallet.
   * @param wallet Solana wallet address.
   * @param params Optional: include "pnl_by_token" for per-token breakdown.
   */
  /**
   * Tracked KOL roster (`GET /kol/wallets`): address, name, X handle, strategy
   * tag, follower counts, tracked-since. Roster only; performance is in
   * `leaderboard()` / `wallet()`. Any key.
   */
  wallets(params?: KolWalletsParams): Promise<KolWalletsResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/wallets", params as Record<string, string | number | boolean | undefined>));
  }

  wallet(wallet: string, params?: KolWalletParams): Promise<KolWalletProfile> {
    return this._fetch(buildUrl(this._baseUrl, `/kol/${encodeURIComponent(wallet)}`, params as Record<string, string | undefined>));
  }

  /**
   * Detect coordinated buying activity across KOL wallets.
   * @param params Optional filters: period, min_kols, limit.
   */
  coordination(params?: KolCoordinationParams): Promise<KolCoordinationResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/coordination", params as Record<string, string | number | undefined>));
  }

  /**
   * KOL activity for a specific token mint.
   * @param mint Token mint address.
   */
  token(mint: string): Promise<KolTokenActivity> {
    return this._fetch(buildUrl(this._baseUrl, `/kol/tokens/${encodeURIComponent(mint)}`));
  }

  /**
   * KOL affinity pairs — which KOLs frequently co-trade the same tokens.
   * @param params Optional: period, min_shared, limit.
   */
  pairs(params?: KolPairsParams): Promise<KolPairsResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/pairs", params as Record<string, string | number | undefined>));
  }

  /**
   * KOL entry/exit timing profile — hold duration, exit speed, activity patterns.
   * @param wallet KOL wallet address.
   * @param params Optional: period.
   */
  timing(wallet: string, params?: KolTimingParams): Promise<KolTimingResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/kol/${encodeURIComponent(wallet)}/timing`, params as Record<string, string | undefined>));
  }

  /**
   * KOL momentum tokens — tokens with accelerating KOL buy interest.
   * @param params Optional: period, min_kols, limit.
   */
  hotTokens(params?: KolHotTokensParams): Promise<KolHotTokensResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/tokens/hot", params as Record<string, string | number | undefined>));
  }

  /**
   * Deep per-wallet PnL breakdown — realized PnL, win rate, profit factor,
   * max drawdown, daily equity curve, and per-token closed/open positions.
   * BASIC: summary only. PRO: + curve + closed positions. ULTRA: + open positions.
   * @param wallet KOL wallet address.
   * @param params Optional: period (7d/30d/90d/180d).
   */
  pnl(wallet: string, params?: KolPnlParams): Promise<KolPnlResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/kol/${encodeURIComponent(wallet)}/pnl`, params as Record<string, string | undefined>));
  }

  /**
   * Tokens ranked by KOL buy volume — pure capital-flow signal.
   * Sub-hour periods (5m/15m/30m) require PRO/ULTRA. BASIC capped at 10 results.
   * @param params Optional: period (5m–12h), min_kols, limit.
   */
  trendingTokens(params?: KolTrendingParams): Promise<KolTrendingResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/tokens/trending", params as Record<string, string | number | undefined>));
  }

  /**
   * Ranked list of KOL buyers for a token, ordered by first-buy timestamp.
   * Each entry includes KOL identity, strategy tag, win rate, early-entry %, and time delta from the first KOL entry.
   * @param mint Token mint address.
   * @param params Optional: limit (1–100).
   */
  tokenEntryOrder(mint: string, params?: KolEntryOrderParams): Promise<KolEntryOrderResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/kol/tokens/${encodeURIComponent(mint)}/entry-order`, params as Record<string, string | number | undefined>));
  }

  /**
   * Every stored KOL trade on one token, newest first, keyset paged with
   * `next_cursor` / exact `has_more` (`token(mint)` is the per-KOL aggregate;
   * this is the per-trade list behind it). Same tier depth as `feed()`: BASIC
   * gets the 5-minute delayed tape and 20 rows per page. KOL trades below the
   * persistence floor (0.05 SOL, or $3.50 on a stable-quoted leg) are not stored.
   * `GET /kol/tokens/{mint}/trades`
   * @param mint Token mint address.
   * @param params Optional: limit (1–200), action, kol, since, cursor.
   */
  tokenTrades(mint: string, params?: KolTokenTradesParams): Promise<KolTokenTradesResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/kol/tokens/${encodeURIComponent(mint)}/trades`, params as Record<string, string | number | undefined>));
  }

  /**
   * Side-by-side comparison of 2–5 KOL wallets.
   * Returns full scores (winrate/ROI/profit factor/early entry/consistency) and, on PRO+, a 30d overlap array.
   * Tier limits: BASIC=2, PRO=4, ULTRA=5.
   * @param params Required: wallets (2–5 Solana addresses).
   */
  compare(params: KolCompareParams): Promise<KolCompareResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/compare", { wallets: params.wallets.join(",") } as Record<string, string>));
  }

  /**
   * Live feed of notable KOL events: consensus clusters, fresh-launch KOL buys, and heating-up wallets.
   * @param params Optional: window (1h/6h/24h), types (subset), limit.
   */
  alerts(params?: KolAlertsParams): Promise<KolAlertsResponse> {
    const { types, ...rest } = params ?? {};
    const flat: Record<string, string | number | undefined> = { ...(rest as Record<string, string | number | undefined>) };
    if (types && types.length > 0) flat.types = types.join(",");
    return this._fetch(buildUrl(this._baseUrl, "/kol/alerts/recent", flat));
  }

  /**
   * Recent first-KOL-touch events on tokens — the moment a tracked KOL was the
   * first to buy a given mint. Filterable by scout tier (S/A/B/C from
   * mv_kol_scout_score), KOL winrate, token age, mint suffix, etc.
   *
   * Backtest: top scouts attract ≥3 follow-on KOLs within 4h ~50% of the time vs ~14% baseline.
   * Median lead time before second KOL is 12s — for trading this signal,
   * subscribe via the `kol:first_touches` WebSocket channel rather than polling.
   *
   * @param params Optional filters; see FirstTouchesParams.
   */
  firstTouches(params?: FirstTouchesParams): Promise<FirstTouchesResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/first-touches", params as Record<string, string | number | undefined>));
  }

  /**
   * v1.9 — Scout leaderboard: top KOLs ranked by scout score, first-touch frequency,
   * and swarm attraction rate. ULTRA only.
   */
  scoutLeaderboard(params?: ScoutLeaderboardParams): Promise<ScoutLeaderboardResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/scouts/leaderboard", params as Record<string, string | number | undefined>));
  }

  /**
   * v1.9 — Coordination history: past coordination alert fires with token, score, KOL count.
   * ULTRA only.
   */
  coordinationHistory(params?: CoordinationHistoryParams): Promise<CoordinationHistoryResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/kol/coordination/history", params as Record<string, string | number | undefined>));
  }
}

// ─── Alpha namespace ─────────────────────────────────────────────────────────

class AlphaClient {
  constructor(private readonly _fetch: <T>(url: string) => Promise<T>, private readonly _baseUrl: string) {}

  /**
   * Leaderboard of statistically profitable wallets ranked by win rate, PnL, or ROI.
   * Scored from 47,000+ early buyers tracked across Pump.fun tokens.
   * BASIC: 25 results, truncated wallets. PRO: 100. ULTRA: 500 + behavioral signals.
   * @param params Optional: period, min_tokens, sort, exclude_bots.
   */
  leaderboard(params?: AlphaLeaderboardParams): Promise<AlphaLeaderboardResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/alpha/leaderboard", params as Record<string, string | number | boolean | undefined>));
  }

  /**
   * Full alpha profile for a single wallet. Per-token trade history, win rate,
   * realized PnL, and bot_signals array explaining the confidence rating.
   * **ULTRA only** — BASIC/PRO receive HTTP 403.
   * @param wallet Solana wallet address.
   */
  wallet(wallet: string): Promise<AlphaWalletResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/alpha/${encodeURIComponent(wallet)}`));
  }

  /**
   * Wallets behaviorally linked to this one — co-bought 3+ tokens within a 2-second
   * window (likely same actor or coordinated group). Returns similarity scores.
   * **ULTRA only** — BASIC/PRO receive HTTP 403.
   * @param wallet Solana wallet address.
   */
  linked(wallet: string): Promise<AlphaLinkedResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/alpha/${encodeURIComponent(wallet)}/linked`));
  }

  /**
   * Cap table: first 10–20 non-deployer early buyers for a token, enriched with
   * historical win rates, PnL, KOL identity, and bundle flags.
   * **BASIC**: HTTP 403. **PRO**: top 10, truncated wallets. **ULTRA**: top 20, full wallets.
   * @param mint Token mint address.
   */
  capTable(mint: string, params?: AlphaCapTableParams): Promise<AlphaCapTableResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/cap-table`, params as Record<string, string | number | boolean | undefined>));
  }

  /**
   * 0–100 buyer quality score for a token's early-buyer cohort.
   * Signal: "positive" (>60), "neutral" (40–60), "negative" (<40). 5-minute cache.
   * BASIC: score + confidence + signal. PRO/ULTRA: + breakdown.
   * @param mint Token mint address.
   */
  buyerQuality(mint: string, params?: AlphaBuyerQualityParams): Promise<AlphaBuyerQualityResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/buyer-quality`, params as Record<string, boolean | undefined>));
  }

  /**
   * v2.13 — Transparent 0–100 token rug-risk/safety score (higher = riskier).
   * Returns a `band` (safe/caution/danger), an explainable `factors` array that
   * sums into the score, and the raw `inputs` (mint/freeze authority, liquidity,
   * transfer fee, Token-2022 flag, burn, launch cohort, deployer bond rate, KOL
   * signal, blacklist). **PRO/ULTRA only** — BASIC receives HTTP 403.
   * @param mint Token mint address.
   */
  risk(mint: string): Promise<TokenRiskResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/risk`));
  }

  /**
   * v2.18 — Bundle-cohort holdings: the wallets that bought a token together
   * (one atomic transaction or the same slot) and how much of supply they still
   * hold. The `bundle` summary block leads with `held_pct_of_supply` (0–1 of
   * total supply the cohort currently holds) alongside `bundle_kind`
   * (`"atomic_tx"` | `"same_slot"` | `"none"`), `wallet_count`, `held_ratio`,
   * `fully_exited`, `buy_volume`, and `tokens_held`.
   * **Tier-gated:** BASIC/TRADER get the `bundle` block only (`wallets: []`);
   * PRO adds the top-10 cohort wallets with flags (`held_ratio`, `has_sold`,
   * `atomic`, `is_kol`); ULTRA returns the full cohort plus identity
   * (`kol_name`, `win_rate`, `bot_confidence`) and per-wallet `tokens_held`.
   * @param mint Token mint address.
   */
  bundle(mint: string, params?: TokenBundleParams): Promise<TokenBundleResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/bundle`, params as Record<string, boolean | undefined>));
  }

  /**
   * Every coordinated buy cluster on a token in a window, the launch bundle AND
   * clusters that enter later: one slot where at least `min_wallets` distinct
   * wallets bought. `bundle()` stays the launch-cohort view. Per cluster: slot,
   * time, `phase`, `wallet_count`, `new_wallets`, `atomic_txs`, volumes,
   * wallets and (for followed clusters) `exit`. `summary.baseline` gives the
   * window's buys per active slot: a cluster is evidence, not a verdict. Only
   * stored buys count. `include_balances: true` adds `held_now` to the 3 most
   * recent clusters. **PRO+.** `GET /tokens/{mint}/bundles`
   * @param mint Token mint address.
   * @param params Optional: window, min_wallets (3–20), limit (1–100), include_balances.
   */
  bundles(mint: string, params?: TokenBundlesParams): Promise<TokenBundlesResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/bundles`, params as Record<string, string | number | boolean | undefined>));
  }

  /**
   * ONE figure: `bundled_pct_of_supply_now`, the share of supply held RIGHT NOW
   * by every bundle wallet (launch bundle plus every cluster wallet in the
   * window, each counted once), read from chain balances. Null when not every
   * wallet could be read, never a partial sum. Cached 30 s per token (`as_of`),
   * so polling is cheap. **PRO+.** `GET /tokens/{mint}/bundle-share`
   * @param mint Token mint address.
   * @param params Optional: window, min_wallets (3–20).
   */
  bundleShare(mint: string, params?: TokenBundleShareParams): Promise<TokenBundleShareResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/bundle-share`, params as Record<string, string | number | undefined>));
  }

  /**
   * Per-venue liquidity map: every DEX pool a token trades in, each flagged
   * live (`is_active`) or parked, with `liquidity_usd`, `last_price_sol`, and
   * `last_swap_at`. The `summary` block rolls up pool/DEX counts, total
   * liquidity, the primary pool/dex, and `top_pool_share_pct` (largest-pool
   * concentration) — a fragmentation read for a token's liquidity.
   * **PRO/ULTRA only** — BASIC receives HTTP 403.
   * @param mint Token mint address.
   */
  tokenPools(mint: string): Promise<TokenPoolsResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/pools`));
  }

  /**
   * v2.14 — OHLCV candlestick time-series (the persisted price/MC trajectory),
   * 1m–1d, rolled up on read. **PRO+**: OHLCV (open/high/low/close/volume_usd/
   * trades/market_cap_usd), last 30 days. **ULTRA**: adds per-bar net flow
   * (buy/sell volume, `net_volume_usd`, buy/sell count, MEV volume), open/close
   * liquidity (LP delta), MC high/low, and full retained history. The response's
   * `net_flow_included` flags which set you received.
   * @param mint Token mint address.
   * @param params tf (default "1h"), limit (1–1000, default 200), from/to (ISO8601).
   */
  candles(mint: string, params: CandlesParams = {}): Promise<CandlesResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/candles`, params as Record<string, string | number | undefined>));
  }

  /**
   * v2.15 — Aggregated buy/sell flow for a token over a 1h or 24h window:
   * unique wallets/buyers/sellers, buy/sell counts and SOL volumes, `net_sol`
   * (buy_sol − sell_sol), and `trades_per_wallet`. **PRO+** — keyed.
   * @param mint Token mint address.
   * @param params window ("1h" default, or "24h").
   */
  tokenFlow(mint: string, params: TokenFlowParams = {}): Promise<TokenFlowResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/flow`, params as Record<string, string | number | undefined>));
  }

  /**
   * v2.21 — Per-pool price-impact / slippage depth: "how much SOL does it take
   * to move the price N%", per pool. Each depth-computable pool returns
   * `spot_price_sol`, `fee_pct`, per-size `quotes` (`tokens_out`,
   * `avg_price_sol`, `price_impact_pct`) and `to_move_price` (SOL to move
   * price 1%/5%/10%). Constant-product AMMs are served from stream reserves
   * (`source: "stream"`, zero-RPC); pump.fun/bonk curves from one live read of
   * the curve's virtual reserves (`source: "live_rpc"`). Concentrated pools
   * (CLMM/Orca/DLMM), Meteora-DBC curves, and unclassified pools land in
   * `unsupported_pools` with a `reason` rather than a wrong number. Impact is
   * per-pool, not router-optimal. **PRO/ULTRA only** — BASIC receives HTTP 403.
   * @param mint Token mint address.
   * @param params sizes — SOL buy sizes as CSV or number[] (max 8, each >0 and
   *   ≤10000; default 0.5,1,5,10).
   */
  tokenDepth(mint: string, params: TokenDepthParams = {}): Promise<TokenDepthResponse> {
    const sizes = Array.isArray(params.sizes) ? params.sizes.join(",") : params.sizes;
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/depth`, { sizes }));
  }

  /**
   * v2.24 — Live holders, holder count + concentration for a Solana mint
   * (`GET /tokens/{mint}/holders`): a full holder census read from the ledger
   * at `confirmed` (every token account of the mint, owner + balance, merged
   * per owner) — who holds NOW, as opposed to `capTable` (who bought first).
   *
   * Hard truths the payload states rather than hides:
   * - `amount_raw` (holders and excluded) is a raw u64 **string** — never a
   *   float; use `BigInt()`. `amount` is the UI-scaled convenience number.
   * - `concentration.holder_count` is EXACT (distinct non-zero owners minus
   *   excluded pools/curves/burns) and null ONLY when the provider refused the
   *   census for a mega-cap mint — then `source.method` is
   *   `"getTokenLargestAccounts"` (top-20 view) with `census_fallback_reason`
   *   set. It is never estimated from trades.
   * - Pools, bonding curves, burns and unattributed program accounts are
   *   EXCLUDED from the circulating denominator and listed in `excluded[]`,
   *   each NAMED where we can (`pool` + `dex` + `pool_address`,
   *   `bonding_curve` for pump.fun/LaunchLab, `burn`, else `program_account`).
   *   The #1 raw account of a fresh memecoin is its own bonding curve.
   * - Disclosure is tier-gated (**PRO** ranks 1–10, **ULTRA** 1–50,
   *   **BUSINESS** 1–100); the concentration maths is tier-independent.
   * - `labels[]` are from MadeOnSol data — empty means unknown to us, not clean.
   *
   * Latency: fresh pump.fun mints <1 s; 200k–550k-account tokens 6–11 s. If the
   * upstream scan is still running the API answers **503** with
   * `error_kind: "holder_scan_in_progress"` and `retry_after_seconds: 20` —
   * the scan continues and is cached, so the retry is instant. `503`
   * `holder_rpc_unavailable` (`retry_after_seconds: 15`) means fail-closed.
   * Both surface as a `MadeOnSolError` with `status === 503`; read
   * `error.body.error_kind` / `error.body.retry_after_seconds`. Unknown mint:
   * 404 `error_kind: "not_a_mint"`. **PRO+** — BASIC receives HTTP 403.
   * @param mint Token mint address.
   */
  holders(mint: string, params?: TokenHoldersParams): Promise<TokenHoldersResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/holders`, params as Record<string, boolean | undefined>));
  }
}

// ─── Token namespace (/token/{mint}) ─────────────────────────────────────────

// ── Sell quote (NOT RELEASED: SELL_QUOTE_API, default off → 404 sell_quote_not_released) ──

export interface SellQuoteParams {
  /** Token amount to sell in RAW units (positive integer string, at most u64). */
  amount: string;
}

/** One venue's exact answer or closed refusal. Every amount is null when refused (never 0 for unknown). */
export interface SellQuoteVenue {
  venue_model: string;
  pool: string;
  status: "ok" | "refused";
  /** Null when ok; one closed reason when refused (OpenAPI enum). */
  reason: string | null;
  reason_detail: string | null;
  retryable: boolean;
  /** Mint of the token the seller receives. */
  quote_mint: string | null;
  quote_decimals: number | null;
  /** NET amount the seller receives after every venue fee, exact integer string, raw quote units. */
  amount_out_raw: string | null;
  gross_out_raw: string | null;
  fees: Record<string, string> | null;
  /** ESTIMATE from a price; never feeds amount_out_raw. */
  amount_out_sol_estimate: number | null;
  amount_out_usd_estimate: number | null;
  estimate_status: "ok" | "native_price_unavailable" | "usd_price_unavailable" | "not_applicable" | null;
  as_of_slot: number | null;
  head_slot: number | null;
  slots_behind_head: number | null;
  age_ms: number | null;
  price_semantics: "snapshot_not_guaranteed";
}

export interface SellQuoteResponse {
  contract: "sell-quote.v1";
  chain: "solana";
  mint: string;
  status: "ok" | "refused";
  reason: string | null;
  reason_detail: string | null;
  retryable: boolean;
  amount_in_raw: string;
  token_decimals: number | null;
  price_semantics: "snapshot_not_guaranteed";
  /** quote mint → pool with the highest amount_out_raw among ok venues. */
  best_pool_by_quote: Record<string, string>;
  quotes: SellQuoteVenue[];
}

class TokenClient {
  constructor(
    private readonly _fetch: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /**
   * Comprehensive per-mint snapshot: price (VWAP), market cap, 24h volume,
   * deployer reputation, KOL smart-money activity, first_seen_at / age_seconds,
   * and blacklist status — all in one call.
   * **ULTRA** adds individual KOL wallet addresses in kol_activity.top_buyers[].
   * @param mint Token mint address (base58).
   */
  /**
   * Insider sell pressure (`GET /tokens/{mint}/insider-flow`): net SOL selling by
   * the creator, early buyers, bundlers and KOLs over the last 5 and 15 minutes,
   * against the window's buy volume and the token's liquidity. Unproven amounts
   * are null with `null_reasons`, never 0. Cached 15 s per token. **PRO+.**
   * @param mint Token mint address.
   */
  insiderFlow(mint: string): Promise<TokenInsiderFlowResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/insider-flow`));
  }

  /**
   * NOT RELEASED (server flag SELL_QUOTE_API off → HTTP 404 `sell_quote_not_released`).
   * Exact sell quote per venue, `GET /tokens/{mint}/sell-quote?amount=<raw>`: what a seller of `amount` raw
   * token units receives on each known venue, NET of fees, in the quote mint's raw units (`quote_mint`,
   * `quote_decimals`), as a snapshot at `as_of_slot` (`price_semantics: "snapshot_not_guaranteed"`). A venue
   * that cannot be proven is `status: "refused"` with a closed `reason` and null amounts. SOL/USD values are
   * estimates. Tier provisional (PRO+).
   * @param mint Token mint address.
   * @param params `amount`: raw token units as a positive integer string (at most u64).
   */
  sellQuote(mint: string, params: SellQuoteParams): Promise<SellQuoteResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/sell-quote`, { amount: params.amount }));
  }

  get(mint: string, params?: TokenGetParams): Promise<TokenResponse> {
    const include = Array.isArray(params?.include) ? params.include.join(",") : params?.include;
    return this._fetch(buildUrl(this._baseUrl, `/token/${encodeURIComponent(mint)}`, include ? { include } : undefined));
  }

  /**
   * Resolve a ticker or name to candidate mints (`GET /tokens/search`), ranked
   * exact ticker, symbol prefix, name prefix, fuzzy — by liquidity inside each
   * tier. Memecoin/launchpad universe only: `q: "SOL"` returns tokens NAMED SOL
   * and `note` says so. Any key, including Free.
   */
  search(params: TokenSearchParams): Promise<TokenSearchResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/tokens/search", { q: params.q, limit: params.limit }));
  }

  /**
   * Batch lookup of up to 50 mints. Returns the same per-mint shape as `get()`
   * in a single round-trip — DB queries batched with `IN(...)`, dex-stream +
   * RPC fan-outs run in parallel. ~10-20x cheaper than N sequential calls.
   * @param mints Array of 1–50 Solana token mints.
   */
  batch(mints: string[]): Promise<TokenBatchResponse> {
    return this._post(`${this._baseUrl}/token/batch`, { mints });
  }

  /**
   * Batch buyer-quality scoring for up to 50 mints. Shares the same 5-minute
   * LRU cache as `alpha.buyerQuality(mint)` — already-warm mints return at
   * near-zero cost. Response includes a `cache_hits` counter.
   * @param mints Array of 1–50 Solana token mints.
   */
  batchBuyerQuality(mints: string[]): Promise<AlphaBuyerQualityBatchResponse> {
    return this._post(`${this._baseUrl}/tokens/batch/buyer-quality`, { mints });
  }

  /**
   * Batch token risk scoring for up to 50 mints — the same transparent 0–100
   * rug-risk result as `client.alpha.risk(mint)` (each stamped with `as_of`) in
   * a single request that counts as 1 against your quota. Untracked mints come
   * back as `{ mint, error: "not_tracked" }` without failing the batch; `tokens`
   * preserves de-duplicated input order and `count` is the number of unique
   * mints. **PRO/ULTRA only.**
   * @param mints Array of 1–50 Solana token mints.
   */
  batchRisk(mints: string[]): Promise<TokenRiskBatchResponse> {
    return this._post(`${this._baseUrl}/tokens/batch/risk`, { mints });
  }

  /**
   * v1.7 — Filtered, sortable token directory. **PRO+** only. Default
   * `min_liq=2000` trims the long tail of phantom-MC tokens (low-liq pools
   * producing absurd VWAP × supply products); pass `min_liq=0` to opt out.
   * Computed filters (`min_volume_1h_usd`, `max_mev_share_pct`, `mc_change_1h_*`)
   * over-fetch 3× from the DB and filter in JS — pagination page size may be
   * smaller than `limit` when these are set. The response includes
   * `pagination.post_filtered` so clients can detect the over-fetch behaviour.
   * @example
   * ```ts
   * const { tokens } = await client.token.list({
   *   min_liq: 10000,
   *   min_volume_1h_usd: 5000,
   *   max_mev_share_pct: 60,
   *   sort: "mc_desc",
   *   limit: 50,
   * });
   * ```
   */
  list(params?: TokenListParams): Promise<TokenListResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/tokens", params as Record<string, string | number | boolean | undefined>));
  }

  /**
   * v2.15 — Pre-bond pump.fun tokens approaching graduation, ranked by velocity
   * (Δprogress/min) — "95% and accelerating" beats "92% stalled". **PRO+** only.
   * Each token is enriched with deployer reputation tier. `progress_pct` comes
   * from on-chain real_token_reserves depletion; `velocity_pct_per_min` is null
   * until a 5-minute snapshot exists; `eta_minutes` is a linear projection.
   * @example
   * ```ts
   * const { tokens } = await client.token.almostBonded({
   *   min_progress: 90,
   *   min_velocity_pct_per_min: 0.5,
   *   sort: "eta_asc",
   *   limit: 25,
   * });
   * ```
   */
  almostBonded(params?: AlmostBondedParams): Promise<AlmostBondedResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/tokens/almost-bonded", params as Record<string, string | number | boolean | undefined>));
  }

  /**
   * v2.20 — Mint-scoped trade tape: every captured trade for a token, cursor-
   * paginated (newest first). Filter by `action`, `wallet`, and a `since`/`until`
   * Unix-seconds window — the default window is the FULL history (unlike
   * `client.wallet.trades()`, which defaults to 90 days).
   *
   * **Coverage honesty:** the tape starts 2026-04-12 and is pump.fun-pipeline
   * scoped — `coverage.history_start` + `coverage.scope` make both visible per
   * call. Trades outside that pipeline are not on the tape. **PRO+**.
   * @param mint Token mint address (base58).
   * @example
   * ```ts
   * let cursor: string | undefined;
   * while (true) {
   *   const page = await client.token.trades(mint, { limit: 500, cursor, action: "buy" });
   *   for (const t of page.trades) processBuy(t);
   *   if (!page.has_more) break;
   *   cursor = page.next_cursor!;
   * }
   * ```
   */
  trades(mint: string, params?: TokenTradesParams): Promise<TokenTradesResponse> {
    return this._fetch(buildUrl(
      this._baseUrl,
      `/tokens/${encodeURIComponent(mint)}/trades`,
      params as Record<string, string | number | undefined>,
    ));
  }

  /**
   * v1.9 — KOL consensus on a token: how many KOLs bought/sold, exit rate,
   * net flow, median entry MC. ULTRA gets individual wallet arrays.
   */
  kolConsensus(mint: string): Promise<KolConsensusResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/kol-consensus`));
  }

  /**
   * v1.9 — Peak MC history for a token: ATH, decline from peak, MC at bond
   * and at 1h/6h/24h/7d after bond.
   */
  peakHistory(mint: string): Promise<PeakHistoryResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/peak-history`));
  }

  /**
   * The wallets that made (or lost) the most on a token, ranked by realized
   * PnL or ROI, each enriched with KOL identity and alpha-wallet reputation
   * (`bot_confidence`, historical win rate / PnL). `limit` PRO <= 25 /
   * ULTRA <= 100; `sort` "pnl" (default) | "roi"; `window_days` 1-180
   * (default 90); `min_bought_sol` default 0.1. PRO+.
   * `GET /tokens/{mint}/top-traders`
   */
  topTraders(mint: string, params?: TokenTopTradersParams): Promise<TokenTopTradersResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/top-traders`, params as Record<string, string | number | undefined>));
  }

  /**
   * v2.25 — Token locks & vesting on a mint (`GET /tokens/{mint}/locks`): every
   * on-chain Streamflow stream, Jupiter Lock vesting escrow and Bonfida
   * token-vesting contract, decoded from the locker programs' account state.
   * Each row carries the schedule (start / cliff / period / end, cliff and
   * per-period amounts), the terms (`cancelable_by_sender` — funds are locked
   * against the RECIPIENT, not the locker; `transferable`, `can_topup`) and a
   * LIVE-derived view computed at request time: `locked_raw` (still locked),
   * `unlocked`, `withdrawn`, `claimable`, `status`, `next_unlock`. `summary`
   * rolls up locked / deposited totals (raw + ui + usd + % of supply), the
   * 7d / 30d forward unlock schedule, the nearest `next_unlock` and
   * `active_cancelable_by_sender`. Answers "did the team lock, how much, until
   * when, and can they pull it".
   *
   * - `*_raw` amounts are base-unit **strings** (use `BigInt()`); ui / usd / pct
   *   fields are `null` when decimals or price are unknown (`token.facts_resolved`).
   * - **LP locks are NOT included** — token / vesting locks only.
   * - `status` / `program` narrow `locks[]` only; `summary` always covers all rows.
   *
   * **PRO+** — BASIC receives HTTP 403. Keyed (`msk_`) API only.
   * @param mint Token mint address (base58).
   * @example
   * ```ts
   * const { summary, locks } = await client.token.locks(mint, { status: "active" });
   * console.log(`${summary.locked_pct_of_supply}% of supply locked, ${summary.unlocking_7d_usd} USD unlocking in 7d`);
   * console.log(`${summary.active_cancelable_by_sender} active locks the locker can still cancel`);
   * ```
   */
  locks(mint: string, params?: TokenLocksParams): Promise<TokenLocksResponse> {
    return this._fetch(buildUrl(
      this._baseUrl,
      `/tokens/${encodeURIComponent(mint)}/locks`,
      params as Record<string, string | number | undefined>,
    ));
  }

  /**
   * v2.25 — Cross-token feed of NEW lock / vesting contracts, newest first
   * (`GET /tokens/locks`): who just locked tokens, of what mint, how much,
   * until when — Streamflow, Jupiter Lock and Bonfida vesting. Each row is the
   * same live-derived contract as `locks()` plus `token` (symbol, decimals,
   * price, MC). Poll incrementally with `since = pagination.next_since`, page
   * back with `before = pagination.next_before`, or subscribe to the
   * **`token:locks`** WS channel (event `token:lock`) for a push the moment the
   * contract lands on-chain. `min_usd` / `min_pct_of_supply` / `status`
   * post-filter (×4 over-fetch — a page may be shorter than `limit`).
   * Backfilled Jupiter Lock rows have no on-chain creation time and are
   * excluded unless `include_estimated: true`. **LP locks are NOT included.**
   * **PRO+** — BASIC receives HTTP 403.
   * @example
   * ```ts
   * let since: string | undefined;
   * for (;;) {
   *   const page = await client.token.locksFeed({ since, min_usd: 10_000 });
   *   for (const l of page.locks) console.log(l.token.symbol, l.amount_usd, "until", l.end_at);
   *   since = page.pagination.next_since ?? since;
   *   await new Promise((r) => setTimeout(r, 30_000));
   * }
   * ```
   */
  locksFeed(params?: TokenLocksFeedParams): Promise<TokenLocksFeedResponse> {
    const q: Record<string, string | number | boolean | undefined> = { ...(params ?? {}) };
    if (typeof q.include_estimated === "boolean") q.include_estimated = q.include_estimated ? "1" : "0";
    return this._fetch(buildUrl(this._baseUrl, "/tokens/locks", q));
  }

  /**
   * v2.25 — Upcoming unlock EVENTS across all active lock / vesting contracts
   * inside a window (`GET /tokens/unlocks`; `within` 1h | 6h | 24h | 3d | 7d
   * (default) | 14d | 30d | 90d): which tokens have locked supply hitting the
   * market, how much, from whose lock. One entry per active contract = its NEXT
   * unlock event in the window (`event`: cliff | period | final | tranche) with
   * `amount_*`, plus `window_amount_*` = that contract's total release over the
   * whole window. Continuous per-second streams (Streamflow payroll) contribute
   * only their cliff / final events. `sort` soonest (default) | largest_usd |
   * largest_pct. Base-unit amounts are strings; usd / pct null when price /
   * supply is unknown. **LP locks are NOT included.** **PRO+** — BASIC receives
   * HTTP 403.
   * @example
   * ```ts
   * const { unlocks } = await client.token.unlocks({ within: "24h", sort: "largest_usd", min_usd: 50_000 });
   * for (const u of unlocks) console.log(u.token.symbol, u.event, u.amount_usd, "in", u.in_seconds, "s");
   * ```
   */
  unlocks(params?: TokenUnlocksParams): Promise<TokenUnlocksResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/tokens/unlocks", params as Record<string, string | number | undefined>));
  }

  /**
   * v2.25 — pump.fun creator-fee sharing on a coin (`GET /tokens/{mint}/fee-shares`):
   * who its creator fees are redirected to. Decodes the on-chain `SharingConfig`
   * (pump_fees PDA `["sharing-config", mint]`): `admin`, `status`, each
   * shareholder's `share_bps` with `is_admin` / `is_social_pda` (a SocialFeePda =
   * fees earmarked for a platform identity — platform 2 = X, `social.user_id` is
   * the platform-native numeric id, NOT the handle — with its lifetime claimed),
   * `redirected_bps` (share going to non-admin addresses), `social_bps` and
   * `is_default` (100% to the creator — a real answer: pump creates one config
   * per coin). Plus `distributions` (every `distribute_creator_fees` payout,
   * pro-rata per shareholder; per-recipient received totals; `past_recipients`
   * no longer in the split), `history` (config created / updated / reset,
   * creator transferred) and `recent_distributions`. `config.source` is
   * `"stream"` (our table — only NON-default configs are stored) or `"chain"`
   * (live PDA read; `config_error` set and `config` null if every RPC endpoint
   * failed). Amounts are quote base units (SOL lamports unless a stable-quoted
   * coin) as strings. **Event / distribution history starts 2026-08-17.**
   * **PRO+** — BASIC receives HTTP 403.
   * @param mint Token mint address (base58).
   * @example
   * ```ts
   * const fs = await client.token.feeShares(mint);
   * if (fs.config?.is_default) console.log("100% of creator fees go to the creator");
   * else for (const s of fs.config?.shareholders ?? []) console.log(s.address, s.share_pct, "%", s.social?.platform_label ?? "");
   * ```
   */
  feeShares(mint: string): Promise<TokenFeeSharesResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/tokens/${encodeURIComponent(mint)}/fee-shares`));
  }

  /**
   * v2.25 — pump.fun fee-event feed, newest first (`GET /tokens/fee-claims`).
   * `type`s: `distribution` (creator fees paid out pro-rata to the SharingConfig
   * shareholders — fees redirected to others — with `payouts[]` per address),
   * `social_claim` (fees earmarked for a platform identity — 2 = X — claimed to
   * a `recipient` wallet), `shares_created` / `shares_updated` / `shares_reset`
   * (config changes), `creator_transferred`, and `creator_claim` (the plain
   * creator vault claim — per creator, carries NO mint; excluded unless you ask
   * for it via `type`). Default 100%-to-creator configs and zero-amount
   * distributions are not stored. Filters `type` (comma list), `mint`,
   * `recipient`, `actor`, `social_platform`, `social_user_id`, `min_sol`; poll
   * with `since = pagination.next_since` or subscribe to the
   * **`token:fee_claims`** WS channel (event `token:fee_claim`). Amounts are
   * quote base units as strings + `amount` / `amount_usd`. **History starts
   * 2026-08-17.** **PRO+** — BASIC receives HTTP 403.
   * @example
   * ```ts
   * const { events } = await client.token.feeClaims({ type: "distribution,social_claim", min_sol: 1 });
   * for (const e of events) console.log(e.type, e.mint, e.amount, e.quote, e.recipient ?? e.payouts?.length);
   * ```
   */
  feeClaims(params?: TokenFeeClaimsParams): Promise<TokenFeeClaimsResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/tokens/fee-claims", params as Record<string, string | number | undefined>));
  }

  /**
   * v2.26 — Token momentum fires, newest first (`GET /tokens/surges`). Two
   * kinds. **`surge`** — a token < 30 min old whose MC runs hard vs its LAUNCH
   * MC: tier `early` (≤ 10 min, ≥ $12k, ≥ 3× launch MC), `strong` (≤ 30 min,
   * ≥ $30k, ≥ 6× launch AND ≥ 2× the lowest sample of the last 3 min — it is
   * climbing NOW), `breakout` (≤ 2 min, ≥ $45k, ≥ 8×); each tier fires at
   * most once per mint and a tier must be SUSTAINED (floor + multiple hold on
   * the current tick and on a sample ≥ 10 s older; nothing fires before 20 s
   * of age — a one-tick mark is a spike, not a surge). **`revival`** — a token
   * with no 1-minute trade candle for ≥ 24 h that started trading again,
   * CONFIRMED by the tape (≥ 5 buys, ≥ $500 buy volume, MC ≥ 1.5× the
   * pre-dormancy close — or ≥ 20 buys / ≥ $5k regardless), never by the price
   * mark alone. Hard gates on both: liquidity ≥ $1.5k and ≥ 2% of MC when
   * known, MC ≤ $100B, and the MC gained must be PAID FOR (buy volume ≥ 3% of
   * the move — a price mark in a spoof pool moves MC on ~$0 of volume).
   *
   * Every row carries `tape` (buys / sells / volume since birth or revival —
   * `tape.source` says whether it was measured on candles or live wallet
   * trades; `unique_buyers` only when the mint is in `token_trades` coverage,
   * `wallet_data_available: false` otherwise, never inferred zero), `kol`,
   * `early_buyers` (first-20 cohort: bundled / sold / sniper wallets),
   * `deployer` and **`risk_flags[]`** — the honest half. Rows ≥ 65 min old
   * also carry `outcome` (MC / peak / low one hour after, `priced_after_1h:
   * false` = no candle in the hour, not zero) and `stats: true` prints
   * per-(kind, tier) hit-rates over `days` — out-of-sample by construction,
   * the fire is recorded before the outcome exists. The live thresholds are
   * echoed in `definitions`. Poll with `since = pagination.next_since` or
   * subscribe to the **`token:surges`** WS channel (events `token:surge` /
   * `token:revival`, typed `TokenSurgeStreamEvent`; server-side filters
   * `TokenSurgesSubscribeFilters`). **PRO+** — BASIC receives HTTP 403.
   * @example
   * ```ts
   * const { events, stats } = await client.token.surges({ kind: "surge", tier: "strong", only_clean: true, stats: true });
   * for (const e of events) console.log(e.symbol, e.market_cap_usd, `${e.mc_multiple}× launch`, e.tape.buys, "buys", e.outcome?.peak_1h_multiple ?? "pending");
   * for (const r of stats?.rows ?? []) console.log(r.kind, r.tier, `${r.up_1h_pct}% up after 1h`, "median peak", r.median_peak_multiple);
   * ```
   */
  surges(params?: TokenSurgesParams): Promise<TokenSurgesResponse> {
    const q: Record<string, string | number | boolean | undefined> = { ...(params ?? {}) } as Record<string, string | number | boolean | undefined>;
    if (Array.isArray(params?.exclude_flags)) q.exclude_flags = params.exclude_flags.join(",");
    if (typeof q.only_clean === "boolean") q.only_clean = q.only_clean ? "1" : "0";
    if (typeof q.stats === "boolean") q.stats = q.stats ? "1" : "0";
    return this._fetch(buildUrl(this._baseUrl, "/tokens/surges", q));
  }
}

// ─── Deployer namespace ───────────────────────────────────────────────────────

class DeployerClient {
  constructor(private readonly _fetch: <T>(url: string) => Promise<T>, private readonly _baseUrl: string) {}

  /**
   * Global deployer statistics.
   */
  stats(): Promise<DeployerStats> {
    return this._fetch(buildUrl(this._baseUrl, "/deployer-hunter/stats"));
  }

  /**
   * Ranked list of deployers.
   * @param params Optional filters: tier, sort, limit, offset.
   */
  leaderboard(params?: DeployerLeaderboardParams): Promise<DeployerLeaderboardResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/deployer-hunter/leaderboard", params as Record<string, string | number | undefined>));
  }

  /**
   * Full profile for a single deployer wallet.
   * @param wallet Solana wallet address.
   */
  profile(wallet: string): Promise<DeployerProfileResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/deployer-hunter/${encodeURIComponent(wallet)}`));
  }

  /**
   * Tokens deployed by a specific wallet.
   * @param wallet Solana wallet address.
   * @param params Optional: limit, offset.
   */
  tokens(wallet: string, params?: DeployerTokensParams): Promise<DeployerTokensResponse> {
    return this._fetch(buildUrl(
      this._baseUrl,
      `/deployer-hunter/${encodeURIComponent(wallet)}/tokens`,
      params as Record<string, number | boolean | undefined>,
    ));
  }

  /**
   * Recent deploy alerts from high-quality deployers.
   * @param params Optional filters: since (ISO datetime), limit, offset, tier.
   * The `tier` filter (elite/good/moderate/rising/cold) is **PRO/ULTRA only** —
   * BASIC subscribers passing it receive HTTP 403.
   */
  alerts(params?: DeployerAlertsParams): Promise<DeployerAlertsResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/deployer-hunter/alerts", params as Record<string, string | number | undefined>));
  }

  /**
   * Alert statistics over a time period.
   * @param params Optional: period ("7d" | "30d" | "all").
   */
  alertStats(params?: DeployerAlertStatsParams): Promise<DeployerAlertStats> {
    return this._fetch(buildUrl(this._baseUrl, "/deployer-hunter/alert-stats", params as Record<string, string | undefined>));
  }

  /**
   * Best-performing tokens deployed by tracked wallets.
   * @param params Optional: period, limit.
   */
  bestTokens(params?: BestTokensParams): Promise<BestTokensResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/deployer-hunter/best-tokens", params as Record<string, string | number | undefined>));
  }

  /**
   * Most recently bonded tokens from tracked deployers.
   * @param params Optional: limit.
   */
  recentBonds(params?: RecentBondsParams): Promise<RecentBondsResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/deployer-hunter/recent-bonds", params as Record<string, number | undefined>));
  }

  /**
   * Deployer skill curve — streaks, rolling bond rate, improvement trend, deployment cadence.
   * Requires Pro or Ultra subscription.
   * @param wallet Deployer wallet address.
   * @param params Optional: `include: "daily_snapshots"` for up to 90 daily tier/bonding snapshots.
   */
  trajectory(wallet: string, params?: { include?: "daily_snapshots" }): Promise<DeployerTrajectoryResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/deployer-hunter/${encodeURIComponent(wallet)}/trajectory`, params as Record<string, string | undefined>));
  }

  /**
   * Daily reputation time-series for a deployer — one snapshot per day capturing
   * the tier, tracked flag, deploy/bond counts, bonding rates, and peak-MC stats
   * that were true on that date. Backtest "was this deployer elite when it
   * launched token X?" without look-ahead bias.
   * @param wallet Deployer wallet address.
   * @param opts Optional: limit (1–365 daily snapshots, default 90).
   */
  deployerHistory(wallet: string, opts?: DeployerHistoryParams): Promise<DeployerHistoryResponse> {
    return this._fetch(buildUrl(
      this._baseUrl,
      `/deployer-hunter/${encodeURIComponent(wallet)}/history`,
      opts as Record<string, number | undefined>,
    ));
  }

  /**
   * A deployer's reputation exactly as it stood on a given date — the latest
   * write-on-change snapshot at or before it, so a backtest sees only what was
   * knowable then. Nothing is ever synthesized: before the deployer's first
   * snapshot you get `as_of: false, snapshot: null`.
   * @param wallet Deployer wallet address.
   * @param opts Optional: `date` (YYYY-MM-DD, default today).
   */
  deployerAsOf(wallet: string, opts?: DeployerAsOfParams): Promise<DeployerAsOfResponse> {
    return this._fetch(buildUrl(
      this._baseUrl,
      `/deployer-hunter/${encodeURIComponent(wallet)}/as-of`,
      opts as Record<string, string | undefined>,
    ));
  }

  /**
   * pump.fun creator-fee rewards for a wallet, answered two ways that are never
   * merged: `collected` (what actually reached the wallet — direct vault claims,
   * social-handle claims, shareholder payouts on any token) and `attributed`
   * (every payout on the tokens this wallet deployed, split `to_self`/`to_others`
   * with `redirected_pct`). Works for non-deployers too (`is_deployer: false`).
   * @param wallet Wallet address.
   */
  deployerRewards(wallet: string): Promise<DeployerRewardsResponse> {
    return this._fetch(buildUrl(this._baseUrl, `/deployer-hunter/${encodeURIComponent(wallet)}/rewards`));
  }

  /**
   * A wallet's deployer activity as ONE newest-first timeline: launches, its own
   * dev buys/sells, creator transfers, fee claims, funding in and capital out.
   * The window applies to each EVENT's own time (PRO 30 d, ULTRA 365 d, BUSINESS
   * unbounded; page clamped to 100 / 100 / 500, echoed in `plan`). History is
   * online-only for now: check `coverage.families.<f>.complete`,
   * `archive_required_before` and `plan.history.archive_only` before reading an
   * empty range as "nothing happened". PRO responses never carry an identity
   * block or a fee-payer address; ULTRA/BUSINESS `identity` is `not_available`
   * until identity stitching is released. Paginate with `next_cursor`.
   * @param wallet Wallet address (deployer or not: `is_deployer` says which).
   * @param opts Optional: limit, cursor, since (ISO 8601), types (comma list).
   */
  deployerActivity(wallet: string, opts?: DeployerActivityParams): Promise<DeployerActivityResponse> {
    return this._fetch(buildUrl(
      this._baseUrl,
      `/deployer-hunter/${encodeURIComponent(wallet)}/activity`,
      opts as Record<string, string | number | undefined>,
    ));
  }
}

// ─── Wallet Tracker namespace ─────────────────────────────────────────────────

class WalletTrackerClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _patch: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _delete: <T>(url: string) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /**
   * List your tracked wallets with labels and remaining capacity.
   */
  watchlist(): Promise<WatchlistResponse> {
    return this._get(buildUrl(this._baseUrl, "/wallet-tracker/watchlist"));
  }

  /**
   * Add a wallet to your watchlist.
   * Returns HTTP 409 if already tracked or tier limit is reached.
   * Limits per chain: PRO 50, ULTRA 250, BUSINESS 1,000 (the Free tier has no wallet tracker).
   * @param params wallet_address (required), label (optional).
   */
  addToWatchlist(params: WatchlistAddParams): Promise<WatchlistAddResponse> {
    return this._post(buildUrl(this._baseUrl, "/wallet-tracker/watchlist"), params);
  }

  /**
   * Remove a wallet from your watchlist.
   * @param address Solana wallet address to remove.
   */
  removeFromWatchlist(address: string): Promise<WalletTrackerDeleteResponse> {
    return this._delete(buildUrl(this._baseUrl, `/wallet-tracker/watchlist/${encodeURIComponent(address)}`));
  }

  /**
   * Update a wallet's label.
   * @param address Solana wallet address.
   * @param params label (string to set, null to clear).
   */
  updateLabel(address: string, params: WatchlistUpdateParams): Promise<WatchlistUpdateResponse> {
    return this._patch(buildUrl(this._baseUrl, `/wallet-tracker/watchlist/${encodeURIComponent(address)}`), params);
  }

  /**
   * Historical events (swaps + transfers) for all watched wallets.
   * BASIC: truncated wallets, no tx_signature, no counterparty.
   * @param params Optional filters: wallet, action, event_type, limit (max 200), before (cursor).
   */
  trades(params?: WalletTrackerTradesParams): Promise<WalletTrackerTradesResponse> {
    return this._get(buildUrl(this._baseUrl, "/wallet-tracker/trades", params as Record<string, string | number | undefined>));
  }

  /**
   * Per-wallet stats (swap counts, SOL bought/sold, last activity).
   * @param params Optional: period (24h/7d/30d), wallet (filter to one address).
   */
  summary(params?: WalletTrackerSummaryParams): Promise<WalletTrackerSummaryResponse> {
    return this._get(buildUrl(this._baseUrl, "/wallet-tracker/summary", params as Record<string, string | undefined>));
  }
}

// ─── Sniper: early deploy observations (ULTRA/BUSINESS/ENTERPRISE) ─────────
// Observed instructions are not proof of execution. No timing lead is promised;
// watchlists narrow the feed without changing its entitlement requirements.

/** Encoded requests, not execution measurements. Missing resource bits stay null. */
export interface EarlyTransactionConfig {
  config_mask: number;
  priority_fee_lamports: string | null;
  compute_unit_limit: number | null;
  loaded_accounts_data_size_limit: number | null;
  heap_size: number | null;
}

export interface SniperDeploy {
  /** Deduplicate by event_id; execution remains unknown until separately resolved. */
  event_id?: string;
  source?: "shredprism" | "deshred";
  outer_instruction_index?: number | null;
  observation_stage?: "observed";
  execution_status?: "unknown" | "succeeded" | "failed" | "unresolved";
  transaction_version?: "legacy" | 0 | 1 | null;
  transaction_config?: EarlyTransactionConfig | null;
  fee_payer?: string | null;
  mint: string;
  name: string | null;
  symbol: string | null;
  deployer_wallet: string;
  signature: string;
  slot: number;
  detected_at: string;
  detection_region: string;
  detection_confirmed: boolean;
  /** Deployer attribution cross-checked against the confirmed create tx (every 15 min). Distinct from `detection_confirmed` (transport-level). */
  attribution_status?: "unverified" | "confirmed" | "corrected" | null;
  attribution_checked_at?: string | null;
  deployer_tier: string | null;
  deployer_bond_rate: number | null;
  deployer_total_bonded: number | null;
  deployer_recent: string | null;
  /** Fraction of the deployer's labeled tokens that ran (peak >=60min after deploy) vs dumped. */
  deployer_runner_rate?: number | null;
  /** Confidence denominator; gate on >=3. */
  deployer_labeled_tokens?: number | null;
  /** Null until separate chain evidence is available; observation is not execution. */
  confirmed_on_chain: boolean | null;
  confirmed_at: string | null;
  /** ShredPrism: first observed successful finalized outcome (observation time); null for legacy deshred rows. */
  finalized_at?: string | null;
  /** v2.20 — slot-window snipe rollup for this deploy (slots [-1..+3]). `null`
   * until the ~10-min settle window has passed or when the mint is outside the
   * pump.fun-pipeline write-gate — absent, not zero. */
  footprint?: SniperFootprint | null;
}

export interface SniperRecentParams {
  /** Only deploys detected after this ISO-8601 timestamp. */
  since?: string;
  /** Filter by deployer reputation tier (ULTRA; PRO is always elite/good). */
  deployer_tier?: "elite" | "good" | "moderate" | "rising" | "cold" | "unranked";
  /** Minimum deployer lifetime bond rate (0–1). */
  min_bond_rate?: number;
  /** Max results, 1–200 (default 50). */
  limit?: number;
  /** ULTRA: narrow the feed to your custom deployer watchlist (any tier). */
  watchlist?: boolean;
}

export interface SniperRecentResponse {
  deploys: SniperDeploy[];
  count: number;
  data_age_seconds: number | null;
  /** Present (true) when watchlist mode was requested but the watchlist is empty. */
  watchlist_empty?: boolean;
}

export interface SniperByDeployerResponse {
  deployer: string;
  deploys: SniperDeploy[];
  count: number;
}

export interface SniperWatchlistEntry {
  deployer_wallet: string;
  label: string | null;
  created_at: string;
}

export interface SniperWatchlistResponse {
  deployers: SniperWatchlistEntry[];
  count: number;
  limit: number;
  remaining: number;
}

export interface SniperWatchlistAddParams {
  /** A single deployer wallet to add. */
  wallet?: string;
  /** Bulk add (max 50 total). */
  wallets?: string[];
  /** Optional label applied to the added deployer(s). */
  label?: string;
}

export interface SniperWatchlistAddResponse {
  added: number;
  deployers?: string[];
  message?: string;
}

export interface SniperWatchlistRemoveResponse {
  removed: string;
}

/**
 * Early deploy observations. ULTRA/BUSINESS/ENTERPRISE; no guaranteed timing lead.
 * Live alerts flow via webhook (`sniper:deploy`), the `sniper:deploys` WebSocket
 * channel; these methods are for catch-up,
 * backtesting, and managing the ULTRA custom watchlist.
 */
class SniperClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _delete: <T>(url: string) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /**
   * Newest-first early deploy feed. ULTRA/BUSINESS/ENTERPRISE only.
   * Pass `watchlist: true` (ULTRA) to narrow to your custom deployer watchlist.
   */
  recent(params?: SniperRecentParams): Promise<SniperRecentResponse> {
    const q: Record<string, string | number | undefined> = {
      since: params?.since,
      deployer_tier: params?.deployer_tier,
      min_bond_rate: params?.min_bond_rate,
      limit: params?.limit,
      watchlist: params?.watchlist ? "true" : undefined,
    };
    return this._get(buildUrl(this._baseUrl, "/sniper/recent", q));
  }

  /** Early deploys filtered to a single deployer wallet. ULTRA+ only. */
  byDeployer(wallet: string, params?: { limit?: number }): Promise<SniperByDeployerResponse> {
    return this._get(buildUrl(this._baseUrl, `/sniper/by-deployer/${encodeURIComponent(wallet)}`, params as Record<string, number | undefined>));
  }

  /** List your custom deployer watchlist (ULTRA, max 50). */
  watchlist(): Promise<SniperWatchlistResponse> {
    return this._get(buildUrl(this._baseUrl, "/sniper/watchlist"));
  }

  /** Add one (`wallet`) or many (`wallets`) deployers to your watchlist. ULTRA only. */
  addToWatchlist(params: SniperWatchlistAddParams): Promise<SniperWatchlistAddResponse> {
    return this._post(buildUrl(this._baseUrl, "/sniper/watchlist"), params);
  }

  /** Remove a deployer from your watchlist. ULTRA only. */
  removeFromWatchlist(wallet: string): Promise<SniperWatchlistRemoveResponse> {
    return this._delete(buildUrl(this._baseUrl, `/sniper/watchlist/${encodeURIComponent(wallet)}`));
  }
}

// ─── Universal wallet namespace (/wallet/{address}/*) ───────────────────────
// New 2026-05-20. Works on any Solana wallet — not just curated KOLs.
// Backed by FIFO cost-basis math on the last 90 days of token_trades.
// Cached in wallet_analyses with dynamic TTL. PRO+ on every method.

class WalletClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /**
   * v2.20 — Bulk wallet reputation flags for 1–100 addresses in one request
   * (`POST /wallet/batch/classify`). Each entry carries the same flag values as
   * the `flags` block of `stats()`: `is_sniper`, `is_bundler` (lifetime),
   * `is_dumper` (rolling 42d), `is_kol` + `kol_name`, `bot_confidence`
   * ("none"/"low"/"medium"/"high" string enum), and the `dump_cluster` cohort
   * stats behind `is_dumper`.
   *
   * **Semantics:** flags are pump.fun-pipeline scoped — `false` means the
   * behavior was not observed by our pipeline, NOT that the wallet is verified
   * clean. **PRO+**.
   * @param wallets 1–100 Solana wallet addresses (base58).
   * @example
   * ```ts
   * const { wallets } = await client.wallet.batchClassify([buyerA, buyerB]);
   * const flagged = wallets.filter(w => w.is_sniper || w.is_dumper);
   * ```
   */
  batchClassify(wallets: string[]): Promise<WalletBatchClassifyResponse> {
    return this._post(`${this._baseUrl}/wallet/batch/classify`, { wallets });
  }

  /**
   * Aggregate stats for any wallet over the last 90 days, plus cross-product
   * flags from KOL / alpha / deployer tables. Sub-100ms even on heavy wallets.
   * Returns 404 if the wallet has no trades AND no flag-table presence.
   * **PRO+**.
   * @param address Solana wallet address (base58, 32–44 chars).
   * @example
   * ```ts
   * const { stats, flags } = await client.wallet.stats("ASVz...ybJk");
   * console.log(`${flags.kol_name ?? address}: ${stats?.total_trades} trades`);
   * ```
   */
  stats(address: string): Promise<WalletStatsResponse> {
    return this._get(buildUrl(this._baseUrl, `/wallet/${encodeURIComponent(address)}`));
  }

  /**
   * Full FIFO cost-basis PnL: realized + unrealized SOL, profit factor, max
   * drawdown, hold-time stats, daily UTC PnL curve, closed positions sorted by
   * pnl desc, open positions hydrated with live prices from mc-tracker.
   *
   * Cached in `wallet_analyses` with dynamic TTL (5min/1h/24h based on last
   * activity). Cache hits don't count against your daily quota and return in
   * < 5ms.
   *
   * **Cost-basis honesty:** observable only inside the data window — wallets
   * that sold tokens bought before that window have the overflow silently
   * discarded rather than fabricated. `notes.cost_basis_observable_from`
   * makes the cutoff visible.
   *
   * **PRO+**.
   * `scope: "recent"` = PnL over the most recent trades that fit the 3-second budget (at most 10,000; never refused for size;
   * labelled with `trades_used`, `covers_full_window`, `truncated_by`). Default `full` = the whole 90-day window.
   * @param address Solana wallet address.
   * @example
   * ```ts
   * const pnl = await client.wallet.pnl("ASVz...ybJk");
   * console.log(`Realized: ${pnl.summary.realized_sol} SOL`);
   * console.log(`Win rate: ${(pnl.summary.win_rate! * 100).toFixed(1)}%`);
   * for (const c of pnl.closed_positions.slice(0, 5)) {
   *   console.log(`  ${c.token_mint.slice(0,8)}…  ${c.pnl_sol > 0 ? '+' : ''}${c.pnl_sol} SOL (${c.roi_pct}% ROI)`);
   * }
   * ```
   */
  pnl(address: string, params?: { scope?: "full" | "recent" }): Promise<WalletPnlResponse> {
    return this._get(buildUrl(this._baseUrl, `/wallet/${encodeURIComponent(address)}/pnl`, params?.scope ? { scope: params.scope } : undefined));
  }

  /**
   * Open positions only — lighter slice of `pnl()` for UIs that don't need the
   * summary or curve. Shares the `wallet_analyses` cache: calling this right
   * after `pnl()` is an immediate cache hit. **PRO+**.
   * @param address Solana wallet address.
   */
  positions(address: string): Promise<WalletPositionsResponse> {
    return this._get(buildUrl(this._baseUrl, `/wallet/${encodeURIComponent(address)}/positions`));
  }

  /**
   * Verified CURRENT on-chain holdings — reads the wallet's actual SPL +
   * Token-2022 token accounts and SOL balance straight from chain, enriches
   * each with our price/MC/name/symbol, and computes `transfer_delta`
   * (on-chain amount − trade-derived net position). A nonzero `transfer_delta`
   * exposes tokens that arrived or left WITHOUT a swap — airdrops, insider
   * funding, wallet-hopping.
   *
   * Distinct from `positions()` (trade-derived FIFO): holdings is "what they
   * actually hold right now". **ULTRA only.**
   * @param address Solana wallet address.
   * @param params Optional: limit (1–500, default 200), min_value_usd (≥0, default 0).
   * @example
   * ```ts
   * const h = await client.wallet.holdings("ASVz...ybJk", { min_value_usd: 10 });
   * console.log(`${h.summary.non_zero} tokens, $${h.summary.total_value_usd}`);
   * for (const t of h.holdings.filter(t => t.transfer_delta && t.transfer_delta > 0)) {
   *   console.log(`  ${t.symbol ?? t.mint.slice(0,8)}: +${t.transfer_delta} arrived without a swap`);
   * }
   * ```
   */
  holdings(address: string, params?: WalletHoldingsParams): Promise<WalletHoldingsResponse> {
    return this._get(buildUrl(
      this._baseUrl,
      `/wallet/${encodeURIComponent(address)}/holdings`,
      params as Record<string, string | number | undefined>,
    ));
  }

  /**
   * Cursor-paginated raw trades. Default window is the last 90 days; override
   * via `since`/`until` (Unix epoch seconds). Default limit 100, max 500.
   *
   * Pagination is stable across DESC ordering — keep paging with `next_cursor`
   * until `has_more === false`. **PRO+**.
   *
   * @example
   * ```ts
   * let cursor: string | undefined;
   * while (true) {
   *   const page = await client.wallet.trades("ASVz...ybJk", { limit: 200, cursor, action: "buy" });
   *   for (const t of page.trades) processBuy(t);
   *   if (!page.has_more) break;
   *   cursor = page.next_cursor!;
   * }
   * ```
   */
  trades(address: string, params?: WalletTradesParams): Promise<WalletTradesResponse> {
    return this._get(buildUrl(
      this._baseUrl,
      `/wallet/${encodeURIComponent(address)}/trades`,
      params as Record<string, string | number | undefined>,
    ));
  }

  /**
   * Point-in-time wallet flags (`GET /wallet/{address}/flags`): for every flag
   * source (deployer, alpha, dump_cluster, kol, sniper, bundler) the latest
   * write-on-change snapshot at or before `as_of` (default now). A null source
   * means we had nothing on the wallet then. Snapshots exist from 2026-08-28.
   * **PRO+**.
   */
  flags(address: string, params?: WalletFlagsParams): Promise<WalletFlagsResponse> {
    return this._get(buildUrl(
      this._baseUrl,
      `/wallet/${encodeURIComponent(address)}/flags`,
      params as Record<string, string | boolean | undefined>,
    ));
  }

  /**
   * Shared-funder evidence (`GET /wallet/{address}/funding`): addresses that sent
   * a qualifying SOL transfer to this wallet AND to other tracked wallets, with
   * the supporting transactions, plus `direct_funding`. Amounts are raw strings.
   * **PRO+**; `relationships` counts inside `direct_funding` are ULTRA+.
   */
  funding(address: string, params?: WalletFundingParams): Promise<WalletFundingResponse> {
    return this._get(buildUrl(
      this._baseUrl,
      `/wallet/${encodeURIComponent(address)}/funding`,
      params as Record<string, number | undefined>,
    ));
  }

  /**
   * Recent trades for up to 50 wallets in one call (`POST /wallet/batch/trades`),
   * the batch twin of `trades()`: newest first, 90-day window. Feed `next_since`
   * back as `since` to poll. One quota unit. **PRO+**.
   */
  batchTrades(params: WalletBatchTradesParams): Promise<WalletBatchTradesResponse> {
    return this._post(`${this._baseUrl}/wallet/batch/trades`, params);
  }

  /**
   * Score a customer-supplied list of up to 200 wallets on FIFO trading
   * performance (`POST /wallet-list/score`). Only the first 25 UNCACHED wallets
   * are computed per call; the rest come back `status: "not_computed"`, so call
   * again. **Enterprise tier only.**
   */
  scoreList(wallets: string[]): Promise<WalletListScoreResponse> {
    return this._post(`${this._baseUrl}/wallet-list/score`, { wallets });
  }
}

// ─── Coordination alerts namespace (v1.1) ───────────────────────────────────

class CoordinationAlertsClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _patch: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _delete: <T>(url: string) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /**
   * List your coordination alert rules.
   * Requires PRO or ULTRA.
   */
  list(): Promise<CoordinationAlertListResponse> {
    return this._get(buildUrl(this._baseUrl, "/kol/coordination/alerts"));
  }

  /**
   * Create a coordination alert rule. Returns the rule plus a one-time
   * `webhook_secret` (save it — used for HMAC-SHA256 signature verification).
   * Tier quotas: PRO 5, ULTRA 20, BUSINESS 100 rules.
   */
  create(params: CoordinationAlertCreateParams): Promise<CoordinationAlertCreateResponse> {
    return this._post(buildUrl(this._baseUrl, "/kol/coordination/alerts"), params);
  }

  /** Fetch a single rule by id. */
  get(id: string): Promise<CoordinationAlertGetResponse> {
    return this._get(buildUrl(this._baseUrl, `/kol/coordination/alerts/${encodeURIComponent(id)}`));
  }

  /** Update a rule (toggle is_active, raise min_score, etc). */
  update(id: string, params: CoordinationAlertUpdateParams): Promise<CoordinationAlertUpdateResponse> {
    return this._patch(buildUrl(this._baseUrl, `/kol/coordination/alerts/${encodeURIComponent(id)}`), params);
  }

  /** Delete a rule. */
  delete(id: string): Promise<CoordinationAlertDeleteResponse> {
    return this._delete(buildUrl(this._baseUrl, `/kol/coordination/alerts/${encodeURIComponent(id)}`));
  }
}

// ─── First-touch webhook subscriptions (ULTRA) ──────────────────────────────

class FirstTouchSubscriptionsClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _patch: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _delete: <T>(url: string) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /**
   * List your first-touch webhook subscriptions.
   * Requires ULTRA. Up to 10 subscriptions per ULTRA user.
   */
  list(): Promise<FirstTouchSubscriptionListResponse> {
    return this._get(buildUrl(this._baseUrl, "/kol/first-touches/subscriptions"));
  }

  /**
   * Create a first-touch webhook subscription. Returns the subscription plus a
   * one-time `webhook_secret` (save it — used for HMAC-SHA256 signature verification).
   * Requires ULTRA.
   */
  create(params: FirstTouchSubscriptionCreateParams): Promise<FirstTouchSubscriptionCreateResponse> {
    return this._post(buildUrl(this._baseUrl, "/kol/first-touches/subscriptions"), params);
  }

  /** Fetch a single subscription by id. */
  get(id: string): Promise<FirstTouchSubscriptionGetResponse> {
    return this._get(buildUrl(this._baseUrl, `/kol/first-touches/subscriptions/${encodeURIComponent(id)}`));
  }

  /** Update a subscription (toggle is_active, change filters, etc). */
  update(id: string, params: FirstTouchSubscriptionUpdateParams): Promise<FirstTouchSubscriptionUpdateResponse> {
    return this._patch(buildUrl(this._baseUrl, `/kol/first-touches/subscriptions/${encodeURIComponent(id)}`), params);
  }

  /** Delete a subscription. */
  delete(id: string): Promise<FirstTouchSubscriptionDeleteResponse> {
    return this._delete(buildUrl(this._baseUrl, `/kol/first-touches/subscriptions/${encodeURIComponent(id)}`));
  }
}

// ─── Price Alerts namespace (v1.9) ──────────────────────────────────────────

class PriceAlertsClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _patch: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _delete: <T>(url: string) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /**
   * List your price alerts.
   * Requires PRO or ULTRA.
   */
  list(): Promise<PriceAlertListResponse> {
    return this._get(buildUrl(this._baseUrl, "/price-alerts"));
  }

  /**
   * Create a price alert. Captures baseline MC from current token_prices.
   * Returns the alert plus a one-time `webhook_secret`.
   * Tier quotas: PRO 5, ULTRA 50, BUSINESS 150 active alerts per chain.
   */
  create(params: PriceAlertCreateParams): Promise<PriceAlertCreateResponse> {
    return this._post(buildUrl(this._baseUrl, "/price-alerts"), params);
  }

  /** Fetch a single alert by id. */
  get(id: number | string): Promise<PriceAlertGetResponse> {
    return this._get(buildUrl(this._baseUrl, `/price-alerts/${encodeURIComponent(id)}`));
  }

  /** Update alert name, delivery mode, webhook URL, or is_active. Thresholds are immutable. */
  update(id: number | string, params: PriceAlertUpdateParams): Promise<PriceAlertUpdateResponse> {
    return this._patch(buildUrl(this._baseUrl, `/price-alerts/${encodeURIComponent(id)}`), params);
  }

  /** Delete an alert and its event history. */
  delete(id: number | string): Promise<PriceAlertDeleteResponse> {
    return this._delete(buildUrl(this._baseUrl, `/price-alerts/${encodeURIComponent(id)}`));
  }

  /**
   * Fired event history (30-day retention). Filter by alert_id, event_type, since.
   */
  events(params?: PriceAlertEventsParams): Promise<PriceAlertEventsResponse> {
    return this._get(buildUrl(this._baseUrl, "/price-alerts/events", params as Record<string, string | number | undefined>));
  }
}

// ─── Copy-trade namespace ────────────────────────────────────────────────────

export type CopyTradeAction = "buy" | "sell" | "both";
export type CopyTradeSizingMode = "fixed" | "proportional" | "percent_source";
export type CopyTradeDeliveryMode = "webhook" | "websocket" | "both";

export interface CopyTradeSubscription {
  id: number;
  name: string | null;
  source_wallets: string[];
  min_trade_sol: number;
  only_action: CopyTradeAction;
  sizing_mode: CopyTradeSizingMode;
  sizing_amount: number;
  delivery_mode: CopyTradeDeliveryMode;
  webhook_url: string | null;
  /** Market-cap band (USD) on the source trade; `null` = no bound. */
  min_mc_usd?: number | null;
  max_mc_usd?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  /**
   * Source wallets that are tracked KOL wallets, read at response time. Under
   * `source_admission: "any_wallet"` (production since 2026-10-04) this is KOL
   * enrichment only; under the legacy `"kol_only"` engine only these produce signals.
   * `null` when the tracking lookup failed (see `warnings`). Server 2026-09-25 on.
   * @deprecated 2026-10-04 — kept and still filled; KOL membership is enrichment only.
   */
  source_wallets_tracked?: string[] | null;
  /**
   * Source wallets that are NOT tracked KOL wallets. Under `source_admission: "any_wallet"`
   * they fire like any other wallet (no Wallet Tracker entry or quota needed); under the
   * legacy `"kol_only"` engine they never produce a signal.
   * @deprecated 2026-10-04 — kept and still filled; KOL membership is enrichment only.
   */
  source_wallets_untracked?: string[] | null;
  /** Present when something needs attention (legacy kol_only: untracked wallets), or tracking could not be determined. */
  warnings?: CopyTradeRuleWarning[];
  /** Server 2026-10-04 — whether the rule can fire right now, separate from `is_active`; see {@link CopyTradeOperationalState}. */
  operational_state?: CopyTradeOperationalState;
  /** Server 2026-10-04 — which trades the RUNNING engine admits. Absent = unknown (legacy kol_only semantics). */
  source_admission?: CopyTradeSourceAdmission;
  /** Server 2026-10-04 — present only with `operational_state: "monitoring_unavailable"`: e.g. `trade_stream_stale`, `source_producer_stale`, `map_stale`, `engine_state_stale`. */
  monitoring_reasons?: string[];
  /** Server 2026-12-06 — live delivery of this rule's signals over the last 7 days. `null` = the summary could not be read (unknown), not zero. */
  delivery_7d?: CopyTradeDelivery7d | null;
}

/**
 * Live delivery of a copy-trade rule's signals over the last 7 days (server 2026-12-06).
 * A signal is created when the source wallet trades and then pushed (WebSocket and/or
 * webhook); `not_delivered_*` count signals created but not pushed live, by reason.
 * A rule with no signals in the window has `signals: 0`.
 */
export interface CopyTradeDelivery7d {
  window_days?: number;
  /** Signals created in the window. */
  signals?: number;
  /** Signals written to a live socket or accepted by the webhook. */
  delivered?: number;
  /** Created while no WebSocket connection was open. */
  not_delivered_ws_not_connected?: number;
  /** Created while a connection was open but not subscribed to the copy-trade channel. */
  not_delivered_ws_not_subscribed?: number;
  /** Not delivered for another reason (webhook failure, replay dropped, ...). */
  not_delivered_other?: number;
  last_signal_at?: string | null;
  last_delivered_at?: string | null;
}

/**
 * Which trades the running copy-trade engine admits. `any_wallet` (production since
 * 2026-10-04): copy-trade rules can now follow any valid wallet, KOL or not (KOL
 * membership is enrichment only). `kol_only`: legacy, only tracked KOL wallets fire.
 */
export type CopyTradeSourceAdmission = "kol_only" | "any_wallet";

/**
 * Whether a copy-trade rule can fire. Under `any_wallet`: `eligible`, or an
 * infrastructure state — `monitoring_pending` (rule changed after the engine's last
 * load, live within seconds), `monitoring_unavailable` (engine / trade stream not
 * reporting; it fires nothing then, see `monitoring_reasons`),
 * `source_capacity_unavailable` (engine source-wallet cap reached). Legacy
 * `kol_only`: `no_tracked_sources` | `unknown`.
 */
export type CopyTradeOperationalState =
  | "eligible" | "monitoring_pending" | "monitoring_unavailable" | "source_capacity_unavailable"
  | "no_tracked_sources" | "unknown";

/** A non-fatal note on a copy-trade rule. The rule is saved unchanged. */
export interface CopyTradeRuleWarning {
  code: "untracked_source_wallets" | "source_wallet_tracking_unavailable" | (string & {});
  message: string;
}

export interface CopyTradeCreateParams {
  name?: string;
  source_wallets: string[];
  min_trade_sol?: number;
  only_action?: CopyTradeAction;
  sizing_mode?: CopyTradeSizingMode;
  sizing_amount: number;
  delivery_mode?: CopyTradeDeliveryMode;
  webhook_url?: string;
  /** Market-cap band (USD, 0 to 1e12, min <= max) on the source trade's MC at trade time. When either bound is set, trades with an unknown MC are dropped. */
  min_mc_usd?: number | null;
  max_mc_usd?: number | null;
}

export interface CopyTradeUpdateParams {
  name?: string | null;
  source_wallets?: string[];
  min_trade_sol?: number;
  only_action?: CopyTradeAction;
  sizing_mode?: CopyTradeSizingMode;
  sizing_amount?: number;
  delivery_mode?: CopyTradeDeliveryMode;
  webhook_url?: string | null;
  is_active?: boolean;
  /** Pass `null` to clear an MC bound. */
  min_mc_usd?: number | null;
  max_mc_usd?: number | null;
}

export interface CopyTradeCreateResponse {
  subscription: CopyTradeSubscription;
  /** Returned ONCE on creation when `webhook_url` is set — store it to verify HMAC signatures. */
  webhook_secret: string | null;
  note?: string;
  /** Same as `subscription.warnings`, repeated at top level when present. */
  warnings?: CopyTradeRuleWarning[];
}

export interface CopyTradeSignal {
  id: number;
  subscription_id: number;
  fired_at: string;
  source_wallet: string;
  action: "buy" | "sell";
  token_mint: string;
  token_symbol: string | null;
  token_name: string | null;
  source_sol_amount: number;
  suggested_sol_amount: number;
  tx_signature: string;
  delivered: boolean;
  delivered_at: string | null;
  /** Market cap (USD) stamped on the source trade when the rule fired. */
  market_cap_usd_at_trade?: number | null;
  /** Token price (USD) at the same moment. */
  price_usd_at_trade?: number | null;
  /** Current market cap (USD) — compare against at-trade for chase-vs-dip context. */
  market_cap_usd?: number | null;
  /** Current last-trade price (USD). */
  last_price_usd?: number | null;
  /** Copy-trade identity v2: the independent action this signal copies (null on
   * `identity_version` 1 rows). Several signals can share one `tx_signature`:
   * dedupe on `id` or `economic_action_id`, never on `tx_signature`. */
  economic_action_id?: string | null;
  /** Copy-trade identity v2: the followed wallet that performed the action. */
  source_actor?: string | null;
  /** Copy-trade identity v2: other followed wallets in the same action. */
  co_actors?: string[];
  /** 1 = one signal per (rule, tx); 2 = one signal per (rule, economic action). */
  identity_version?: 1 | 2;
}

export interface CopyTradeSignalsParams {
  subscription_id?: number;
  /** ISO 8601 — only signals fired at-or-after this time. */
  since?: string;
  /** 1–500, default 50. */
  limit?: number;
}

class CopyTradeClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _patch: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _delete: <T>(url: string) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /** List your copy-trade rules. Requires PRO or ULTRA. */
  subscriptions(): Promise<{ subscriptions: CopyTradeSubscription[] }> {
    return this._get(buildUrl(this._baseUrl, "/copytrade/subscriptions"));
  }

  /**
   * Create a copy-trade rule (mirror N source wallets). Returns a one-time
   * `webhook_secret` when `webhook_url` is set — save it. Tier quotas: PRO 3
   * rules × 5 wallets, ULTRA 20 × 50, BUSINESS 100 × 250.
   */
  create(params: CopyTradeCreateParams): Promise<CopyTradeCreateResponse> {
    return this._post(buildUrl(this._baseUrl, "/copytrade/subscriptions"), params);
  }

  /** Fetch a single rule by id. */
  get(id: number | string): Promise<{ subscription: CopyTradeSubscription }> {
    return this._get(buildUrl(this._baseUrl, `/copytrade/subscriptions/${encodeURIComponent(id)}`));
  }

  /** Update any field on a rule. */
  update(id: number | string, params: CopyTradeUpdateParams): Promise<{ subscription: CopyTradeSubscription }> {
    return this._patch(buildUrl(this._baseUrl, `/copytrade/subscriptions/${encodeURIComponent(id)}`), params);
  }

  /** Delete a rule and its signal history. */
  delete(id: number | string): Promise<{ deleted: boolean }> {
    return this._delete(buildUrl(this._baseUrl, `/copytrade/subscriptions/${encodeURIComponent(id)}`));
  }

  /** Fired signal history (up to 7 days). Filter by subscription_id, since, limit. */
  signals(params?: CopyTradeSignalsParams): Promise<{ signals: CopyTradeSignal[] }> {
    return this._get(buildUrl(this._baseUrl, "/copytrade/signals", params as Record<string, string | number | undefined>));
  }
}

// ─── Tools namespace ─────────────────────────────────────────────────────────

class ToolsClient {
  constructor(private readonly _fetch: <T>(url: string) => Promise<T>, private readonly _baseUrl: string) {}

  /**
   * Search the MadeOnSol tool directory.
   * @param params Optional: q (search query), category (slug), limit.
   */
  search(params?: ToolsSearchParams): Promise<ToolsSearchResponse> {
    return this._fetch(buildUrl(this._baseUrl, "/tools/search", params as Record<string, string | number | undefined>));
  }
}

// ─── Stream namespace ───────────────────────────────────────────────────────

class StreamClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _delete: <T>(url: string) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /**
   * Issue your WebSocket streaming token. Stream tokens never expire (since
   * 2026-08-27): every call returns the same token until your subscription
   * lapses or you pass `{ rotate: true }`, which replaces it (the previous
   * value keeps working for 60 s). `expires_at` / `next_refresh_at` are always
   * `null` — the server never rotates on its own and never sends
   * `token_refresh` unless you rotated. A `4001` close means "mint again"
   * (lapsed or rotated), never a timer. Authenticate the handshake with
   * `Authorization: Bearer <token>` (`?token=` still works, masked in logs).
   * Pro/Ultra: ws_url for KOL/deployer event streaming.
   * Ultra only: dex_ws_url for all-DEX trade streaming.
   */
  getToken(opts?: { rotate?: boolean }): Promise<StreamToken> {
    return this._post(buildUrl(this._baseUrl, "/stream/token"), opts?.rotate ? { rotate: true } : undefined);
  }

  /**
   * List your live WebSocket sessions across the KOL/deployer (`ws-streaming`)
   * and all-DEX (`dex-stream`) services — id, tier, subscribed channels, connect
   * time, remote IP, and messages sent. Useful for auditing open connections and
   * finding a ghost session that's holding a connection slot. **PRO/ULTRA only.**
   */
  sessions(): Promise<StreamSessionsResponse> {
    return this._get(buildUrl(this._baseUrl, "/stream/sessions"));
  }

  /**
   * Force-close (evict) a live WebSocket session by id — frees the connection
   * slot a ghost/stale socket is holding. Returns `{ evicted: true, id }`; throws
   * a 404 if no live session has that id, or a 400 if `id` is not a positive
   * integer. **PRO/ULTRA only.**
   * @param id Session id (positive integer, as a number or string).
   */
  deleteSession(id: number | string): Promise<StreamSessionEvictResponse> {
    return this._delete(buildUrl(this._baseUrl, `/stream/sessions/${encodeURIComponent(id)}`));
  }

  /**
   * Open a managed real-time WebSocket stream. Handles token fetch + refresh,
   * auto-reconnect with backoff, heartbeat liveness, and typed events for you.
   *
   * @example
   * const stream = client.stream.connect();
   * stream.on("kol:trade", (t) => console.log(t));
   * stream.subscribe(["kol:trades", "deployer:alerts"]);
   */
  connect(opts?: Omit<StreamClientOptions, "getToken">): MadeOnSolStream {
    return new MadeOnSolStream({ ...opts, getToken: () => this.getToken() });
  }
}

// ─── Webhook namespace ──────────────────────────────────────────────────────

class WebhookClient {
  constructor(
    private readonly _get: <T>(url: string) => Promise<T>,
    private readonly _post: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _patch: <T>(url: string, body?: unknown) => Promise<T>,
    private readonly _delete: <T>(url: string) => Promise<T>,
    private readonly _baseUrl: string,
  ) {}

  /** List all webhooks. */
  list(): Promise<WebhookListResponse> {
    return this._get(buildUrl(this._baseUrl, "/webhooks"));
  }

  /** Create a new webhook. */
  create(params: WebhookCreateParams): Promise<WebhookCreateResponse> {
    return this._post(buildUrl(this._baseUrl, "/webhooks"), params);
  }

  /** One webhook plus its most recent deliveries. */
  get(id: number): Promise<WebhookGetResponse> {
    return this._get(buildUrl(this._baseUrl, `/webhooks/${id}`));
  }

  /** Update a webhook. */
  update(id: number, params: WebhookUpdateParams): Promise<WebhookUpdateResponse> {
    return this._patch(buildUrl(this._baseUrl, `/webhooks/${id}`), params);
  }

  /** Delete a webhook. */
  delete(id: number): Promise<WebhookDeleteResponse> {
    return this._delete(buildUrl(this._baseUrl, `/webhooks/${id}`));
  }

  /** Send a test payload to a webhook. */
  test(webhookId: number, event?: WebhookEvent): Promise<WebhookTestResponse> {
    return this._post(buildUrl(this._baseUrl, "/webhooks/test"), event ? { webhook_id: webhookId, event } : { webhook_id: webhookId });
  }
}

// ─── Main client ─────────────────────────────────────────────────────────────

/**
 * MadeOnSol API client.
 *
 * Supports two authentication methods:
 * - **MadeOnSol API key** — starts with `msk_`, get one free at https://madeonsol.com/pricing
 *
 * @example
 * ```ts
 * import { MadeOnSol } from "madeonsol";
 *
 * const client = new MadeOnSol({ apiKey: "msk_your_api_key_here" });
 *
 * const { trades } = await client.kol.feed({ limit: 10, action: "buy" });
 * const { deployers } = await client.deployer.leaderboard({ tier: "elite" });
 * const { alerts } = await client.deployer.alerts({ limit: 5 });
 * ```
 */
export class MadeOnSol {
  /** KOL wallet tracking endpoints. */
  readonly kol: KolClient;
  /** Pump.fun deployer intelligence endpoints. */
  readonly deployer: DeployerClient;
  /** Alpha wallet intelligence: leaderboard, profiles, cap tables, buyer quality. */
  readonly alpha: AlphaClient;
  /** Token intelligence — comprehensive per-mint snapshot + batch lookups. */
  readonly token: TokenClient;
  /** Solana tool directory endpoints. */
  readonly tools: ToolsClient;
  /** WebSocket streaming token (Pro/Ultra). */
  readonly stream: StreamClient;
  /** Webhook management (Pro/Ultra). */
  readonly webhooks: WebhookClient;
  /** Wallet tracker: watchlist CRUD, trades, and per-wallet stats. */
  readonly walletTracker: WalletTrackerClient;
  /** Universal wallet endpoints — stats, FIFO PnL, open positions, paginated trades for any Solana wallet. PRO+. */
  readonly wallet: WalletClient;
  /** Coordination alert rules CRUD (v1.1) — PRO/ULTRA. */
  readonly coordinationAlerts: CoordinationAlertsClient;
  /** First-touch webhook subscriptions CRUD — ULTRA only. Use `kol.firstTouches()` for read-only queries. */
  readonly firstTouchSubscriptions: FirstTouchSubscriptionsClient;
  /** Price alerts CRUD — PRO/ULTRA. Sub-second dip/recovery detection. */
  readonly priceAlerts: PriceAlertsClient;
  /** Early deploy observations + custom watchlist — ULTRA/BUSINESS/ENTERPRISE. */
  readonly sniper: SniperClient;
  /** Copy-trade rules + fired signals — PRO/ULTRA. */
  readonly copytrade: CopyTradeClient;

  private readonly _apiKey: string;
  private readonly _baseUrl: string;

  constructor(config: MadeOnSolConfig) {
    if (!config || !config.apiKey || typeof config.apiKey !== "string") {
      // Print the hint as well — a bare throw can be swallowed by error handlers
      // and the user never sees the link. console.error guarantees stderr.
      console.error(
        "\n[madeonsol] Missing API key.\n" +
        "  → Get a free key (200 req/day, no card) at https://madeonsol.com/pricing\n" +
        "  → Then: new MadeOnSol({ apiKey: process.env.MADEONSOL_API_KEY })\n",
      );
      throw new Error(
        "MadeOnSol: apiKey is required. Get a free key at https://madeonsol.com/pricing",
      );
    }
    this._apiKey = config.apiKey;
    this._baseUrl = BASE_URL;

    const boundGet = this._request.bind(this);
    const boundPost = ((url: string, body?: unknown) => this._requestWithBody("POST", url, body)) as <T>(url: string, body?: unknown) => Promise<T>;
    const boundPatch = ((url: string, body?: unknown) => this._requestWithBody("PATCH", url, body)) as <T>(url: string, body?: unknown) => Promise<T>;
    const boundDelete = ((url: string) => this._requestWithBody("DELETE", url)) as <T>(url: string) => Promise<T>;

    this.kol = new KolClient(boundGet, this._baseUrl);
    this.deployer = new DeployerClient(boundGet, this._baseUrl);
    this.alpha = new AlphaClient(boundGet, this._baseUrl);
    this.token = new TokenClient(boundGet, boundPost, this._baseUrl);
    this.tools = new ToolsClient(boundGet, this._baseUrl);
    this.stream = new StreamClient(boundGet, boundPost, boundDelete, this._baseUrl);
    this.webhooks = new WebhookClient(boundGet, boundPost, boundPatch, boundDelete, this._baseUrl);
    this.walletTracker = new WalletTrackerClient(boundGet, boundPost, boundPatch, boundDelete, this._baseUrl);
    this.wallet = new WalletClient(boundGet, boundPost, this._baseUrl);
    this.coordinationAlerts = new CoordinationAlertsClient(boundGet, boundPost, boundPatch, boundDelete, this._baseUrl);
    this.firstTouchSubscriptions = new FirstTouchSubscriptionsClient(boundGet, boundPost, boundPatch, boundDelete, this._baseUrl);
    this.priceAlerts = new PriceAlertsClient(boundGet, boundPost, boundPatch, boundDelete, this._baseUrl);
    this.sniper = new SniperClient(boundGet, boundPost, boundDelete, this._baseUrl);
    this.copytrade = new CopyTradeClient(boundGet, boundPost, boundPatch, boundDelete, this._baseUrl);
  }

  private _headers(): Record<string, string> {
    return { Authorization: `Bearer ${this._apiKey}`, Accept: "application/json", "User-Agent": "madeonsol-sdk/4.8.0" };
  }

  /**
   * v1.7 — Inspect your own quota, tier, and feature usage. Reads from the
   * same in-memory counters that drive rate-limit enforcement, so the
   * `quota.daily.remaining` returned here is authoritative (no header parsing).
   * Available to every authenticated tier.
   *
   * @example
   * ```ts
   * const me = await client.me();
   * console.log(`${me.tier}: ${me.quota.daily.remaining}/${me.quota.daily.limit} req left today`);
   * if (me.quota.daily.remaining < 100) {
   *   // self-throttle
   * }
   * ```
   */
  me(): Promise<MeResponse> {
    return this._request(buildUrl(this._baseUrl, "/me"));
  }

  /**
   * Signal Scorecard for one signal (`GET /signals/{name}/performance`):
   * out-of-sample per-bucket hit rate, base rate and lift. `history: true` adds
   * the per-snapshot series. Available on all tiers.
   *
   * @param name Signal name — see `listSignals()` (e.g. "dump_cluster_count", "scout_first_touch").
   * @example
   * ```ts
   * const perf = await client.getSignalPerformance("dump_cluster_count");
   * for (const b of perf.buckets) console.log(b.bucket, b.hit_rate, b.lift);
   * ```
   */
  getSignalPerformance(name: SignalName | string, params?: { history?: boolean }): Promise<SignalPerformanceResponse> {
    return this._request(buildUrl(this._baseUrl, `/signals/${encodeURIComponent(name)}/performance`, params));
  }

  /**
   * Signal inbox (`GET /signals/inbox`): your coordination, copy-trade, RHC
   * coordination and RHC copy-trade signals in ONE resumable order, including
   * signals fired while you were offline. Deduplicate on `delivery_id`.
   * Fetching does not acknowledge: call `ackSignalInbox()`. Pass
   * `cursor: "acked"` to resume from your acknowledged position. **PRO+.**
   * Answers 503 `feature_disabled` until the inbox is enabled server-side.
   */
  signalInbox(params?: SignalInboxParams): Promise<SignalInboxResponse> {
    const products = Array.isArray(params?.products) ? params.products.join(",") : params?.products;
    return this._request(buildUrl(this._baseUrl, "/signals/inbox", {
      products, cursor: params?.cursor, since: params?.since, limit: params?.limit,
    }));
  }

  /**
   * Acknowledge inbox signals up to and including `cursor` (`POST /signals/inbox/ack`).
   * Monotonic read marker: nothing is deleted. **PRO+.**
   */
  ackSignalInbox(params: SignalInboxAckParams): Promise<SignalInboxAckResponse> {
    return this._requestWithBody("POST", `${this._baseUrl}/signals/inbox/ack`, params);
  }

  /** Signal Scorecard catalog (`GET /signals`): every signal, its methodology and its performance endpoint. Any key. */
  listSignals(): Promise<SignalsCatalogResponse> {
    return this._request(buildUrl(this._baseUrl, "/signals"));
  }

  /**
   * As-of dataset manifests (`GET /manifests`): one nightly manifest per dataset
   * (rows in the last 24 h, min/max event time, planner row estimate,
   * `schema_hash`, `fingerprint`). Cite the fingerprint to name the exact data
   * state a report used; `dataset` walks one dataset's history. Any key.
   */
  manifests(params?: ManifestsParams): Promise<ManifestsResponse> {
    return this._request(buildUrl(this._baseUrl, "/manifests", params as Record<string, string | number | undefined>));
  }

  private async _request<T>(url: string): Promise<T> {
    const response = await fetch(url, { method: "GET", headers: this._headers() });
    return this._handleResponse<T>(response);
  }

  private async _requestWithBody<T>(method: string, url: string, body?: unknown): Promise<T> {
    const response = await fetch(url, {
      method,
      headers: { ...this._headers(), "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return this._handleResponse<T>(response);
  }

  private async _handleResponse<T>(response: Response): Promise<T> {
    let responseBody: unknown;
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      responseBody = await response.json();
    } else {
      responseBody = await response.text();
    }

    if (!response.ok) {
      const body =
        typeof responseBody === "object" && responseBody !== null
          ? (responseBody as Record<string, unknown>)
          : null;
      const errField = body && typeof body.error === "string" ? body.error : null;
      const msgField = body && typeof body.message === "string" ? body.message : null;
      const message = errField ?? msgField ?? `Request failed with status ${response.status}`;
      throw new MadeOnSolError(message, response.status, responseBody);
    }

    return responseBody as T;
  }
}

// Re-export config type for convenience
export type { MadeOnSolConfig as Config };
