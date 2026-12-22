# LEDGER — scenario corpus → aiOptions flags → cases

Status for every row is `parity-to-rust: pending`: the goldens were generated
against the current `calc/src/ai.ts` behavior (current-behavior snapshot), and
the follow-up effort (RNB-SOLVER golden dumper + `FieldInput` extension) will
regenerate `expected` from the Rust solver and flip these rows as it goes.
Nothing here is a parity claim yet.

Flag notes:
- `playerMagnetRisenAiOpt` is flipped in `f12_status_flags_all_on` but is **dead
  in `ai.ts`** (read into a variable, never used — the file even carries a
  `TODO: investigate` comment). Flipping it produces no behavior change; the
  case still pins the four live flags around it.
- `playerCharmedOrConfusedAiOpt` is not exercised by any family in this ticket's
  list (it feeds `paraIncentive` only); no family names it. Left for the
  follow-up's rule-case effort.
- `enableDebugLogging` is false everywhere (it only drives a console.log).

| # | Family | Flags exercised | Cases | Status |
|---|--------|-----------------|-------|--------|
| 1 | AI mon at 1HP: Sucker Punch timing | `suckerPunchAiOpt` (off/on pair) | `f1_sucker_1hp_opt_off`, `f1_sucker_1hp_opt_on`, `f1_sucker_full_hp_opt_off` | parity-to-rust: pending |
| 2 | OHKO available vs not; kill move not highest-priority | — (state-based) | `f2_ohko_available`, `f2_ohko_multi_kill_tie`, `f2_ohko_not_available`, `f2_kill_not_highest_priority` | parity-to-rust: pending |
| 3 | Focus Sash / Sturdy survival blocks "kill" logic | — (item/ability state) | `f3_sash_fullhp_suppressed`, `f3_sash_damaged_desperation`, `f3_sturdy_fullhp_suppressed`, `f3_sturdy_damaged` | parity-to-rust: pending |
| 4 | Status-only movesets (bp 0 path through `getMoveIsStatus`) | — | `f4_status_only_baseline`, `f4_status_only_recovery_low`, `f4_seismic_toss_not_status` | parity-to-rust: pending |
| 5 | Mixed setup + status | — (HP/status state) | `f5_dd_taunt_baseline`, `f5_dd_twohko_downweighted`, `f5_dd_player_asleep_upweighted` | parity-to-rust: pending |
| 6 | Toxic/burn/hail secondary damage kills (`getAiDeadToSecondaryDamage`) | — (status/toxicCounter/weather) | `f6_psn_1hp_protect_blocked`, `f6_tox_counter_protect_blocked`, `f6_hail_1hp_protect_blocked`, `f6_hail_ice_protect_allowed` | parity-to-rust: pending |
| 7 | Shell Smash self-KO (`getAIDeadAfterShellSmash`) | — (item/HP/speed state) | `f7_ss_faster_safe`, `f7_ss_faster_dead_now`, `f7_ss_slower_killed_now`, `f7_ss_sash_fullhp_safe` | parity-to-rust: pending |
| 8 | Recover/heal logic (`shouldAIRecover`) at low/high HP | — (HP/status state) | `f8_recover_slower_low_fullweight`, `f8_recover_slower_mid_75`, `f8_recover_full_hp_discouraged`, `f8_recover_tox_blocked` | parity-to-rust: pending |
| 9 | lastMonAiOpt both sides | `lastMonAiOpt`, `playerLastMonAiOpt` | `f9_baton_pass_baseline`, `f9_baton_pass_lastmon_blocked`, `f9_explosion_lastmon_off`, `f9_explosion_both_last_penalized` | parity-to-rust: pending |
| 10 | firstTurnOut both sides; playerFirstTurnOut | `firstTurnOutAiOpt`, `playerFirstTurnOutAiOpt`, `encoreAiOpt` (const true) | `f10_fake_out_first_turn`, `f10_fake_out_later_turn`, `f10_encore_player_first_out`, `f10_encore_player_not_first` | parity-to-rust: pending |
| 11 | protectIncentive / protectDisincentive / protected last 1 & 2 turns | `protectIncentiveAiOpt`, `protectDisincentiveAiOpt`, `protectLastAiOpt`, `protectLastTwoAiOpt` | `f11_protect_baseline`, `f11_protect_incentive`, `f11_protect_disincentive`, `f11_protect_last_turn_split`, `f11_protect_last_two_blocked` | parity-to-rust: pending |
| 12 | encoreIncentive, taunt, imprison, magnet rise (both sides), playerGrounded | `encoreAiOpt`, `tauntAiOpt`, `imprisonAiOpt`, `magnetRiseAiOpt`, `playerMagnetRisenAiOpt` (dead flag), `playerGroundedAiOpt` | `f12_status_flags_all_off`, `f12_status_flags_all_on`, `f12_player_grounded_off`, `f12_player_grounded_on` | parity-to-rust: pending |
| 13 | Multi-hit moves (scaled damage path), Triple Axel | — | `f13_dual_wingbeat_two_hit`, `f13_triple_axel_progressive`, `f13_player_multihit_kill_assessment` | parity-to-rust: pending |
| 14 | Crit mutation path (`isCrit` true, non-guaranteed-crit move), Sniper | — (field `isCrit`, Sniper ability) | `f14_crit_player_dampened`, `f14_nocrit_player_deadly`, `f14_sniper_crit_further_dampened`, `f14_crit_guaranteed_exempt` | parity-to-rust: pending |
| 15 | Weather/terrain, Trick Room, Tailwind, screens, hazards, Leech Seed | `firstTurnOutAiOpt` (const, SR scoring) | `f15_trick_room_up_faster`, `f15_trick_room_down_slower`, `f15_sr_clean_first_turn`, `f15_sr_already_up_useless`, `f15_tailwind_leech_clean`, `f15_tailwind_leech_up_useless`, `f15_sun_boosted_fire`, `f15_psychic_terrain_no_priority` | parity-to-rust: pending |
| 16 | 4x weakness kills, speed ties, paralysis speed reversal | — | `f16_4x_weakness_kill`, `f16_speed_tie_kill_faster_treated`, `f16_para_reversal_incentive`, `f16_para_no_reversal_baseline` | parity-to-rust: pending |

Coverage notes for the follow-up:
- Screens are covered by the pre-existing `reflect_screen` case (attackerSide
  `isReflect`); Tailwind/Leech Seed/isSR/TR states are covered by family 15;
  `isGravity` and `isCrit` are wired in the builder but `isGravity` has no case
  yet (it feeds the high-crit-SE half-weight path only — the existing
  `high_crit_super_effective` case covers the non-gravity side).
- The builder now passes each mon's own `ability`/`item` onto its Move objects
  (mirroring `shared_controls.js`), so `move.ability`/`move.item` reads in
  `ai.ts` (Sturdy/Focus Sash suppression, Sand Veil/Safety Goggles immunity,
  Power Herb, Scope Lens, Unaware/Infiltrator/Contrary checks) behave as they do
  in the live app.
