/**
 * Provider-neutral response schemas for all 4 resume endpoints.
 * Defined in standard JSON Schema format — compatible with both
 * Gemini (responseSchema) and Claude (tool_use input_schema).
 *
 * These schemas must never contain user-supplied data.
 */

export interface JsonSchema {
  type: string;
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  required?: string[];
  nullable?: boolean;
  enum?: string[];
}

const NULLABLE_STRING: JsonSchema = {
  type: 'string',
  nullable: true,
};

const STRING_ARRAY: JsonSchema = {
  type: 'array',
  items: { type: 'string' },
};

const SCORE_WITH_ISSUES: JsonSchema = {
  type: 'object',
  properties: {
    score: { type: 'number' },
    issues: STRING_ARRAY,
  },
  required: ['score', 'issues'],
};

// ---------------------------------------------------------------------------
// /resume/parse
// ---------------------------------------------------------------------------

export const PARSE_RESPONSE_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    personal_info: {
      type: 'object',
      nullable: true,
      properties: {
        full_name: NULLABLE_STRING,
        email: NULLABLE_STRING,
        phone: NULLABLE_STRING,
        location: NULLABLE_STRING,
        linkedin: NULLABLE_STRING,
        github: NULLABLE_STRING,
        website: NULLABLE_STRING,
        portfolio: NULLABLE_STRING,
      },
      required: [
        'full_name',
        'email',
        'phone',
        'location',
        'linkedin',
        'github',
        'website',
        'portfolio',
      ],
    },
    summary: NULLABLE_STRING,
    experience: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          company: NULLABLE_STRING,
          title: NULLABLE_STRING,
          location: NULLABLE_STRING,
          start_date: NULLABLE_STRING,
          end_date: NULLABLE_STRING,
          is_current: { type: 'boolean', nullable: true },
          description: NULLABLE_STRING,
          achievements: STRING_ARRAY,
          technologies: STRING_ARRAY,
        },
        required: [
          'company',
          'title',
          'location',
          'start_date',
          'end_date',
          'is_current',
          'description',
          'achievements',
          'technologies',
        ],
      },
    },
    education: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          institution: NULLABLE_STRING,
          degree: NULLABLE_STRING,
          field_of_study: NULLABLE_STRING,
          start_date: NULLABLE_STRING,
          end_date: NULLABLE_STRING,
          gpa: NULLABLE_STRING,
          honors: NULLABLE_STRING,
        },
        required: [
          'institution',
          'degree',
          'field_of_study',
          'start_date',
          'end_date',
          'gpa',
          'honors',
        ],
      },
    },
    skills: {
      type: 'object',
      nullable: true,
      properties: {
        technical: STRING_ARRAY,
        languages: STRING_ARRAY,
        frameworks: STRING_ARRAY,
        tools: STRING_ARRAY,
        soft_skills: STRING_ARRAY,
        certifications: STRING_ARRAY,
        other: STRING_ARRAY,
      },
      required: [
        'technical',
        'languages',
        'frameworks',
        'tools',
        'soft_skills',
        'certifications',
        'other',
      ],
    },
    projects: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: NULLABLE_STRING,
          description: NULLABLE_STRING,
          technologies: STRING_ARRAY,
          url: NULLABLE_STRING,
        },
        required: ['name', 'description', 'technologies', 'url'],
      },
    },
    languages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          language: NULLABLE_STRING,
          proficiency: NULLABLE_STRING,
        },
        required: ['language', 'proficiency'],
      },
    },
    total_years_experience: { type: 'number', nullable: true },
    seniority_level: {
      type: 'string',
      nullable: true,
      enum: [
        'intern',
        'junior',
        'mid',
        'senior',
        'lead',
        'principal',
        'executive',
      ],
    },
  },
  required: [
    'personal_info',
    'summary',
    'experience',
    'education',
    'skills',
    'projects',
    'languages',
    'total_years_experience',
    'seniority_level',
  ],
};

// ---------------------------------------------------------------------------
// /resume/match
// ---------------------------------------------------------------------------

export const MATCH_RESPONSE_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    overall_score: { type: 'number' },
    verdict: {
      type: 'string',
      enum: [
        'strong_match',
        'good_match',
        'partial_match',
        'weak_match',
        'no_match',
      ],
    },
    summary: { type: 'string' },
    breakdown: {
      type: 'object',
      properties: {
        skills: {
          type: 'object',
          properties: {
            score: { type: 'number' },
            matched_skills: STRING_ARRAY,
            missing_required_skills: STRING_ARRAY,
            missing_preferred_skills: STRING_ARRAY,
          },
          required: [
            'score',
            'matched_skills',
            'missing_required_skills',
            'missing_preferred_skills',
          ],
        },
        experience: {
          type: 'object',
          properties: {
            score: { type: 'number' },
            required_years: { type: 'number', nullable: true },
            candidate_years: { type: 'number', nullable: true },
            relevant_roles: STRING_ARRAY,
            notes: { type: 'string' },
          },
          required: [
            'score',
            'required_years',
            'candidate_years',
            'relevant_roles',
            'notes',
          ],
        },
        education: {
          type: 'object',
          properties: {
            score: { type: 'number' },
            notes: { type: 'string' },
          },
          required: ['score', 'notes'],
        },
        industry: {
          type: 'object',
          properties: {
            score: { type: 'number' },
            notes: { type: 'string' },
          },
          required: ['score', 'notes'],
        },
      },
      required: ['skills', 'experience', 'education', 'industry'],
    },
    strengths: STRING_ARRAY,
    weaknesses: STRING_ARRAY,
    recommendation: { type: 'string' },
  },
  required: [
    'overall_score',
    'verdict',
    'summary',
    'breakdown',
    'strengths',
    'weaknesses',
    'recommendation',
  ],
};

// ---------------------------------------------------------------------------
// /resume/gaps
// ---------------------------------------------------------------------------

export const GAPS_RESPONSE_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    total_gap_score: { type: 'number' },
    summary: { type: 'string' },
    critical_gaps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          skill: { type: 'string' },
          importance: {
            type: 'string',
            enum: ['required', 'preferred'],
          },
          candidate_level: {
            type: 'string',
            enum: ['none', 'beginner', 'intermediate', 'advanced'],
          },
          required_level: {
            type: 'string',
            enum: ['beginner', 'intermediate', 'advanced', 'expert'],
          },
          how_to_bridge: { type: 'string' },
          estimated_time_to_learn: { type: 'string' },
          resources: STRING_ARRAY,
        },
        required: [
          'skill',
          'importance',
          'candidate_level',
          'required_level',
          'how_to_bridge',
          'estimated_time_to_learn',
          'resources',
        ],
      },
    },
    nice_to_have_gaps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          skill: { type: 'string' },
          how_to_bridge: { type: 'string' },
          estimated_time_to_learn: { type: 'string' },
        },
        required: ['skill', 'how_to_bridge', 'estimated_time_to_learn'],
      },
    },
    experience_gaps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          area: { type: 'string' },
          details: { type: 'string' },
          how_to_bridge: { type: 'string' },
        },
        required: ['area', 'details', 'how_to_bridge'],
      },
    },
    strengths_to_highlight: STRING_ARRAY,
    overall_readiness: {
      type: 'string',
      enum: [
        'ready_now',
        '1_3_months',
        '3_6_months',
        '6_12_months',
        '12_plus_months',
      ],
    },
    action_plan: STRING_ARRAY,
  },
  required: [
    'total_gap_score',
    'summary',
    'critical_gaps',
    'nice_to_have_gaps',
    'experience_gaps',
    'strengths_to_highlight',
    'overall_readiness',
    'action_plan',
  ],
};

// ---------------------------------------------------------------------------
// /resume/score
// ---------------------------------------------------------------------------

export const SCORE_RESPONSE_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    overall_score: { type: 'number' },
    grade: { type: 'string', enum: ['A', 'B', 'C', 'D', 'F'] },
    ats_friendly: { type: 'boolean' },
    summary: { type: 'string' },
    section_scores: {
      type: 'object',
      properties: {
        contact_info: SCORE_WITH_ISSUES,
        summary: SCORE_WITH_ISSUES,
        work_experience: SCORE_WITH_ISSUES,
        education: SCORE_WITH_ISSUES,
        skills: SCORE_WITH_ISSUES,
        formatting: SCORE_WITH_ISSUES,
      },
      required: [
        'contact_info',
        'summary',
        'work_experience',
        'education',
        'skills',
        'formatting',
      ],
    },
    ats_issues: STRING_ARRAY,
    improvements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          priority: {
            type: 'string',
            enum: ['high', 'medium', 'low'],
          },
          section: { type: 'string' },
          issue: { type: 'string' },
          suggestion: { type: 'string' },
        },
        required: ['priority', 'section', 'issue', 'suggestion'],
      },
    },
    strengths: STRING_ARRAY,
    keywords_detected: STRING_ARRAY,
    estimated_ats_pass_rate: { type: 'number' },
  },
  required: [
    'overall_score',
    'grade',
    'ats_friendly',
    'summary',
    'section_scores',
    'ats_issues',
    'improvements',
    'strengths',
    'keywords_detected',
    'estimated_ats_pass_rate',
  ],
};
