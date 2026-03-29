package cheetahres

// Grade represents the overall resume quality grade.
type Grade string

const (
	GradeA Grade = "A"
	GradeB Grade = "B"
	GradeC Grade = "C"
	GradeD Grade = "D"
	GradeF Grade = "F"
)

// Priority represents the urgency of an improvement suggestion.
type Priority string

const (
	PriorityHigh   Priority = "high"
	PriorityMedium Priority = "medium"
	PriorityLow    Priority = "low"
)

// SectionScore contains the score and issues for a single resume section.
type SectionScore struct {
	Score  int      `json:"score"`
	Issues []string `json:"issues"`
}

// SectionScores contains scores for all evaluated resume sections.
type SectionScores struct {
	ContactInfo    SectionScore `json:"contact_info"`
	Summary        SectionScore `json:"summary"`
	WorkExperience SectionScore `json:"work_experience"`
	Education      SectionScore `json:"education"`
	Skills         SectionScore `json:"skills"`
	Formatting     SectionScore `json:"formatting"`
}

// Improvement represents a single improvement suggestion.
type Improvement struct {
	Priority   Priority `json:"priority"`
	Section    string   `json:"section"`
	Issue      string   `json:"issue"`
	Suggestion string   `json:"suggestion"`
}

// ScoreResponse is the response from the /resume/score endpoint.
type ScoreResponse struct {
	OverallScore        int           `json:"overall_score"`
	Grade               Grade         `json:"grade"`
	ATSFriendly         bool          `json:"ats_friendly"`
	Summary             string        `json:"summary"`
	SectionScores       SectionScores `json:"section_scores"`
	ATSIssues           []string      `json:"ats_issues"`
	Improvements        []Improvement `json:"improvements"`
	Strengths           []string      `json:"strengths"`
	KeywordsDetected    []string      `json:"keywords_detected"`
	EstimatedATSPassRate int          `json:"estimated_ats_pass_rate"`
}
