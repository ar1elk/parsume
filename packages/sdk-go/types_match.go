package cheetahres

// MatchVerdict represents the overall match assessment.
type MatchVerdict string

const (
	VerdictStrongMatch  MatchVerdict = "strong_match"
	VerdictGoodMatch    MatchVerdict = "good_match"
	VerdictPartialMatch MatchVerdict = "partial_match"
	VerdictWeakMatch    MatchVerdict = "weak_match"
	VerdictNoMatch      MatchVerdict = "no_match"
)

// SkillsMatch contains the skills matching breakdown.
type SkillsMatch struct {
	Score                 int      `json:"score"`
	MatchedSkills         []string `json:"matched_skills"`
	MissingRequiredSkills []string `json:"missing_required_skills"`
	MissingPreferredSkills []string `json:"missing_preferred_skills"`
}

// ExperienceMatch contains the experience matching breakdown.
type ExperienceMatch struct {
	Score          int      `json:"score"`
	RequiredYears  *float64 `json:"required_years"`
	CandidateYears *float64 `json:"candidate_years"`
	RelevantRoles  []string `json:"relevant_roles"`
	Notes          string   `json:"notes"`
}

// EducationMatch contains the education matching breakdown.
type EducationMatch struct {
	Score int    `json:"score"`
	Notes string `json:"notes"`
}

// IndustryMatch contains the industry matching breakdown.
type IndustryMatch struct {
	Score int    `json:"score"`
	Notes string `json:"notes"`
}

// MatchBreakdown contains all category-level match scores.
type MatchBreakdown struct {
	Skills     SkillsMatch     `json:"skills"`
	Experience ExperienceMatch `json:"experience"`
	Education  EducationMatch  `json:"education"`
	Industry   IndustryMatch   `json:"industry"`
}

// MatchResponse is the response from the /resume/match endpoint.
type MatchResponse struct {
	OverallScore   int            `json:"overall_score"`
	Verdict        MatchVerdict   `json:"verdict"`
	Summary        string         `json:"summary"`
	Breakdown      MatchBreakdown `json:"breakdown"`
	Strengths      []string       `json:"strengths"`
	Weaknesses     []string       `json:"weaknesses"`
	Recommendation string         `json:"recommendation"`
}
