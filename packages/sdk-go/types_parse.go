package cheetahres

// SeniorityLevel represents the candidate's experience level.
type SeniorityLevel string

const (
	SeniorityIntern    SeniorityLevel = "intern"
	SeniorityJunior    SeniorityLevel = "junior"
	SeniorityMid       SeniorityLevel = "mid"
	SenioritySenior    SeniorityLevel = "senior"
	SeniorityLead      SeniorityLevel = "lead"
	SeniorityPrincipal SeniorityLevel = "principal"
	SeniorityExecutive SeniorityLevel = "executive"
)

// PersonalInfo contains the candidate's contact and profile information.
type PersonalInfo struct {
	FullName  *string `json:"full_name"`
	Email     *string `json:"email"`
	Phone     *string `json:"phone"`
	Location  *string `json:"location"`
	LinkedIn  *string `json:"linkedin"`
	GitHub    *string `json:"github"`
	Website   *string `json:"website"`
	Portfolio *string `json:"portfolio"`
}

// Experience represents a single work experience entry.
type Experience struct {
	Company      *string  `json:"company"`
	Title        *string  `json:"title"`
	Location     *string  `json:"location"`
	StartDate    *string  `json:"start_date"`
	EndDate      *string  `json:"end_date"`
	IsCurrent    *bool    `json:"is_current"`
	Description  *string  `json:"description"`
	Achievements []string `json:"achievements"`
	Technologies []string `json:"technologies"`
}

// Education represents a single education entry.
type Education struct {
	Institution  *string `json:"institution"`
	Degree       *string `json:"degree"`
	FieldOfStudy *string `json:"field_of_study"`
	StartDate    *string `json:"start_date"`
	EndDate      *string `json:"end_date"`
	GPA          *string `json:"gpa"`
	Honors       *string `json:"honors"`
}

// Skills contains categorized skill lists extracted from the resume.
type Skills struct {
	Technical      []string `json:"technical"`
	Languages      []string `json:"languages"`
	Frameworks     []string `json:"frameworks"`
	Tools          []string `json:"tools"`
	SoftSkills     []string `json:"soft_skills"`
	Certifications []string `json:"certifications"`
	Other          []string `json:"other"`
}

// Project represents a single project entry.
type Project struct {
	Name         *string  `json:"name"`
	Description  *string  `json:"description"`
	Technologies []string `json:"technologies"`
	URL          *string  `json:"url"`
}

// Language represents a spoken language and proficiency level.
type Language struct {
	Language    *string `json:"language"`
	Proficiency *string `json:"proficiency"`
}

// ParseResponse is the response from the /resume/parse endpoint.
type ParseResponse struct {
	PersonalInfo         *PersonalInfo   `json:"personal_info"`
	Summary              *string         `json:"summary"`
	Experience           []Experience    `json:"experience"`
	Education            []Education     `json:"education"`
	Skills               *Skills         `json:"skills"`
	Projects             []Project       `json:"projects"`
	Languages            []Language      `json:"languages"`
	TotalYearsExperience *float64        `json:"total_years_experience"`
	SeniorityLevel       *SeniorityLevel `json:"seniority_level"`
}
