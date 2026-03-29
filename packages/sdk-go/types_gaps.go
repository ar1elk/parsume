package cheetahres

// Importance represents whether a skill is required or preferred.
type Importance string

const (
	ImportanceRequired  Importance = "required"
	ImportancePreferred Importance = "preferred"
)

// CandidateLevel represents the candidate's skill proficiency.
type CandidateLevel string

const (
	CandidateLevelNone         CandidateLevel = "none"
	CandidateLevelBeginner     CandidateLevel = "beginner"
	CandidateLevelIntermediate CandidateLevel = "intermediate"
	CandidateLevelAdvanced     CandidateLevel = "advanced"
)

// RequiredLevel represents the job's required skill proficiency.
type RequiredLevel string

const (
	RequiredLevelBeginner     RequiredLevel = "beginner"
	RequiredLevelIntermediate RequiredLevel = "intermediate"
	RequiredLevelAdvanced     RequiredLevel = "advanced"
	RequiredLevelExpert       RequiredLevel = "expert"
)

// OverallReadiness represents how soon the candidate could fill the role.
type OverallReadiness string

const (
	ReadinessReadyNow      OverallReadiness = "ready_now"
	Readiness1To3Months    OverallReadiness = "1_3_months"
	Readiness3To6Months    OverallReadiness = "3_6_months"
	Readiness6To12Months   OverallReadiness = "6_12_months"
	Readiness12PlusMonths  OverallReadiness = "12_plus_months"
)

// CriticalGap represents a critical skill gap between the candidate and the job.
type CriticalGap struct {
	Skill                string         `json:"skill"`
	Importance           Importance     `json:"importance"`
	CandidateLevel       CandidateLevel `json:"candidate_level"`
	RequiredLevel        RequiredLevel  `json:"required_level"`
	HowToBridge          string         `json:"how_to_bridge"`
	EstimatedTimeToLearn string         `json:"estimated_time_to_learn"`
	Resources            []string       `json:"resources"`
}

// NiceToHaveGap represents a non-critical skill gap.
type NiceToHaveGap struct {
	Skill                string `json:"skill"`
	HowToBridge          string `json:"how_to_bridge"`
	EstimatedTimeToLearn string `json:"estimated_time_to_learn"`
}

// ExperienceGap represents a gap in relevant experience.
type ExperienceGap struct {
	Area        string `json:"area"`
	Details     string `json:"details"`
	HowToBridge string `json:"how_to_bridge"`
}

// GapsResponse is the response from the /resume/gaps endpoint.
type GapsResponse struct {
	TotalGapScore        int              `json:"total_gap_score"`
	Summary              string           `json:"summary"`
	CriticalGaps         []CriticalGap    `json:"critical_gaps"`
	NiceToHaveGaps       []NiceToHaveGap  `json:"nice_to_have_gaps"`
	ExperienceGaps       []ExperienceGap  `json:"experience_gaps"`
	StrengthsToHighlight []string         `json:"strengths_to_highlight"`
	OverallReadiness     OverallReadiness `json:"overall_readiness"`
	ActionPlan           []string         `json:"action_plan"`
}
