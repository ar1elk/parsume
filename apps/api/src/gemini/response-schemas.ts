import { SchemaType, type Schema } from '@google/generative-ai';

const NULLABLE_STRING: Schema = {
  type: SchemaType.STRING,
  nullable: true,
};

const STRING_ARRAY: Schema = {
  type: SchemaType.ARRAY,
  items: { type: SchemaType.STRING },
};

const SCORE_WITH_ISSUES: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    score: { type: SchemaType.NUMBER },
    issues: STRING_ARRAY,
  },
  required: ['score', 'issues'],
};

// ---------------------------------------------------------------------------
// /resume/parse
// ---------------------------------------------------------------------------

export const PARSE_RESPONSE_SCHEMA: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    personal_info: {
      type: SchemaType.OBJECT,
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
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          company: NULLABLE_STRING,
          title: NULLABLE_STRING,
          location: NULLABLE_STRING,
          start_date: NULLABLE_STRING,
          end_date: NULLABLE_STRING,
          is_current: { type: SchemaType.BOOLEAN, nullable: true },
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
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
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
      type: SchemaType.OBJECT,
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
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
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
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          language: NULLABLE_STRING,
          proficiency: NULLABLE_STRING,
        },
        required: ['language', 'proficiency'],
      },
    },
    total_years_experience: { type: SchemaType.NUMBER, nullable: true },
    seniority_level: NULLABLE_STRING,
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

export const MATCH_RESPONSE_SCHEMA: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    overall_score: { type: SchemaType.NUMBER },
    verdict: { type: SchemaType.STRING },
    summary: { type: SchemaType.STRING },
    breakdown: {
      type: SchemaType.OBJECT,
      properties: {
        skills: {
          type: SchemaType.OBJECT,
          properties: {
            score: { type: SchemaType.NUMBER },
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
          type: SchemaType.OBJECT,
          properties: {
            score: { type: SchemaType.NUMBER },
            required_years: { type: SchemaType.NUMBER, nullable: true },
            candidate_years: { type: SchemaType.NUMBER, nullable: true },
            relevant_roles: STRING_ARRAY,
            notes: { type: SchemaType.STRING },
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
          type: SchemaType.OBJECT,
          properties: {
            score: { type: SchemaType.NUMBER },
            notes: { type: SchemaType.STRING },
          },
          required: ['score', 'notes'],
        },
        industry: {
          type: SchemaType.OBJECT,
          properties: {
            score: { type: SchemaType.NUMBER },
            notes: { type: SchemaType.STRING },
          },
          required: ['score', 'notes'],
        },
      },
      required: ['skills', 'experience', 'education', 'industry'],
    },
    strengths: STRING_ARRAY,
    weaknesses: STRING_ARRAY,
    recommendation: { type: SchemaType.STRING },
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

export const GAPS_RESPONSE_SCHEMA: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    total_gap_score: { type: SchemaType.NUMBER },
    summary: { type: SchemaType.STRING },
    critical_gaps: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          skill: { type: SchemaType.STRING },
          importance: { type: SchemaType.STRING },
          candidate_level: { type: SchemaType.STRING },
          required_level: { type: SchemaType.STRING },
          how_to_bridge: { type: SchemaType.STRING },
          estimated_time_to_learn: { type: SchemaType.STRING },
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
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          skill: { type: SchemaType.STRING },
          how_to_bridge: { type: SchemaType.STRING },
          estimated_time_to_learn: { type: SchemaType.STRING },
        },
        required: ['skill', 'how_to_bridge', 'estimated_time_to_learn'],
      },
    },
    experience_gaps: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          area: { type: SchemaType.STRING },
          details: { type: SchemaType.STRING },
          how_to_bridge: { type: SchemaType.STRING },
        },
        required: ['area', 'details', 'how_to_bridge'],
      },
    },
    strengths_to_highlight: STRING_ARRAY,
    overall_readiness: { type: SchemaType.STRING },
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

export const SCORE_RESPONSE_SCHEMA: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    overall_score: { type: SchemaType.NUMBER },
    grade: { type: SchemaType.STRING },
    ats_friendly: { type: SchemaType.BOOLEAN },
    summary: { type: SchemaType.STRING },
    section_scores: {
      type: SchemaType.OBJECT,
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
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          priority: { type: SchemaType.STRING },
          section: { type: SchemaType.STRING },
          issue: { type: SchemaType.STRING },
          suggestion: { type: SchemaType.STRING },
        },
        required: ['priority', 'section', 'issue', 'suggestion'],
      },
    },
    strengths: STRING_ARRAY,
    keywords_detected: STRING_ARRAY,
    estimated_ats_pass_rate: { type: SchemaType.NUMBER },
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
