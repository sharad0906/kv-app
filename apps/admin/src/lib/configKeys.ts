// Defaults from spec/seed/config.json. The API has no GET /admin/config yet (see THREAD), so the editor shows these as the starting value.
export const CONFIG_DEFAULTS: Record<string, unknown> = {
  "COMMISSION_PCT": 10,
  "COMMISSION_FREE_DAYS": 90,
  "GST_ON_COMMISSION_PCT": 18,
  "SPORT_CITY_MIN_COACHES": 15,
  "MAX_SPORTS_PER_COACH": 5,
  "MAX_CHILDREN_PER_PARENT": 6,
  "COACH_SCORE_WEIGHTS": {
    "reviews": 0.35,
    "retention": 0.25,
    "improvement": 0.2,
    "verification": 0.1,
    "responsiveness": 0.1
  },
  "REVIEW_PRIOR": {
    "count": 10,
    "mean": 4.0
  },
  "PLAYER_RATING": {
    "base": 1000,
    "perPoint": 175,
    "unverifiedFactor": 0.8,
    "attendanceFactors": [
      {
        "minRate": 0.75,
        "factor": 1.0
      },
      {
        "minRate": 0.5,
        "factor": 0.9
      },
      {
        "minRate": 0,
        "factor": 0.8
      }
    ]
  },
  "BOOKING_HOLD_MINUTES": 10,
  "ENROLMENT_HOLD_MINUTES": 15,
  "WAITLIST_OFFER_HOURS": 24,
  "SESSION_GENERATION_WEEKS": 8,
  "PAYOUT_MIN_PAISE": 10000,
  "QR_TOKEN_TTL_SECONDS": 60,
  "QUIET_HOURS_IST": {
    "start": "21:30",
    "end": "07:30"
  },
  "OTP": {
    "ttlSeconds": 300,
    "maxSendsPer15Min": 3,
    "maxVerifyAttempts": 5
  }
};

export function parseConfigValue(raw: string): { ok: true; value: unknown } | { ok: false } {
  try { return { ok: true, value: JSON.parse(raw) }; } catch { return { ok: false }; }
}
