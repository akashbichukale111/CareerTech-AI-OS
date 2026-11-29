# Database Entity-Relationship Diagram

```mermaid
erDiagram
  tenants ||--o{ users : "has"
  tenants ||--o{ career_profiles : "scopes"
  users ||--|| career_profiles : "owns"
  users ||--o{ assessment_sessions : "takes"
  users ||--o{ career_shortlists : "saves"
  users ||--o{ career_matches : "receives"
  users ||--o{ skill_gaps : "tracks"
  users ||--o{ roadmaps : "owns"
  users ||--o{ ai_agent_runs : "triggers"
  users ||--o{ audit_logs : "generates"

  career_profiles ||--o{ education_records : "has"
  career_profiles ||--o{ profile_skills : "has"
  skills ||--o{ profile_skills : "referenced_by"
  career_profiles ||--o{ profile_interests : "has"
  interests ||--o{ profile_interests : "referenced_by"

  assessment_templates ||--o{ assessment_questions : "contains"
  assessment_templates ||--o{ assessment_sessions : "instantiates"
  assessment_sessions ||--o{ assessment_responses : "collects"
  assessment_sessions ||--o| assessment_results : "produces"

  roadmaps ||--o{ roadmap_milestones : "contains"
  knowledge_documents ||--o{ knowledge_chunks : "splits_into"
```
