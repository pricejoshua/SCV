/**
 * Attendance Likelihood Constants
 *
 * Probability weights for estimating event attendance based on
 * household likelihood ratings. Derived from industry wedding
 * attendance data (RSVPify, The Knot, Zola).
 */

/**
 * Maps the 1-5 likelihoodOfAttending scale to attendance probability.
 */
export const LIKELIHOOD_WEIGHTS: Record<number, number> = {
  1: 0.15, // Unlikely — outer circle / destination guests
  2: 0.35, // Not Sure — out-of-town acquaintances
  3: 0.55, // Maybe — casual friends / average out-of-town
  4: 0.8, // Likely — close friends, extended family
  5: 0.95, // Very Likely — immediate family, bridal party
}

/**
 * Weight used when a household has no likelihood set (null).
 */
export const DEFAULT_LIKELIHOOD_WEIGHT = 0.65

/**
 * Share of granted plus-ones expected to actually be used. A guest tagged
 * "Plus One" who hasn't named a guest yet adds this much on top of their own
 * expected attendance. Wedding planning guides commonly put plus-one uptake at
 * roughly half to two-thirds; 0.6 sits in the middle of that range.
 */
export const PLUS_ONE_USE_RATE = 0.6

/**
 * Kids expected from a household tagged "Can Bring Kids" that hasn't listed
 * any yet, before weighting by the parent's own chance of coming. A guess: the
 * tag is for families who may or may not bring theirs, so about one child per
 * household. Once kids are listed at RSVP they count through their own
 * invitations instead.
 */
export const EXPECTED_KIDS_PER_HOUSEHOLD = 1

/**
 * Display labels for the 1-5 likelihoodOfAttending scale.
 */
export const LIKELIHOOD_LABELS = ['Unlikely', 'Not Sure', 'Maybe', 'Likely', 'Very Likely'] as const
