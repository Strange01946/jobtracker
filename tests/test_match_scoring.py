import unittest

from fastapi import HTTPException

from backend.job_description import JobDescriptionUnavailable
from backend.match import RequirementAnalysis, RequirementEvidence, build_match_result


JD = "Build Python APIs. Deploy services with Docker. Write pytest tests. Preferred: GitHub Actions."
RESUME = "Built Python\nAPIs for inventory reporting. Skills: Docker. Built workflows with GitHub Actions."
SUGGESTIONS = ["Describe the Python API project.", "Build and test a containerized service."]


def assessment(name, jd_quote, status, resume_quote=None):
    return RequirementEvidence(name=name, jd_quote=jd_quote, status=status, resume_quote=resume_quote)


def result_for(required, preferred):
    analysis = RequirementAnalysis(
        required_requirements=required,
        preferred_requirements=preferred,
        improvement_suggestions=SUGGESTIONS,
    )
    return build_match_result(analysis, RESUME, JD)


class MatchScoringTests(unittest.TestCase):
    def test_weighted_score_and_exact_wrapped_evidence(self):
        result = result_for(
            [assessment("Python APIs", "Build Python APIs", "demonstrated", "Built Python APIs for inventory reporting."),
             assessment("Docker", "Deploy services with Docker", "partial", "Skills: Docker."),
             assessment("pytest", "Write pytest tests", "not_evidenced")],
            [assessment("GitHub Actions", "GitHub Actions", "demonstrated", "Built workflows with GitHub Actions.")],
        )
        self.assertEqual(result.match_score, 55)
        self.assertEqual(result.required_requirements[0].resume_quote, "Built Python\nAPIs for inventory reporting.")
        self.assertIsNone(result.required_requirements[2].resume_quote)
        self.assertEqual(result.missing_skills, ["Docker", "pytest"])

    def test_duplicate_preferred_criterion_counts_once_as_required(self):
        result = result_for(
            [assessment("Docker", "Deploy services with Docker", "partial", "Skills: Docker.")],
            [assessment("DOCKER", "Docker", "demonstrated", "Skills: Docker.")],
        )
        self.assertEqual(result.match_score, 50)
        self.assertEqual(result.preferred_requirements, [])

    def test_preferred_only_can_receive_full_credit(self):
        result = result_for([], [assessment("GitHub Actions", "GitHub Actions", "demonstrated", "Built workflows with GitHub Actions.")])
        self.assertEqual(result.match_score, 100)

    def test_unverified_requirement_or_resume_quote_is_rejected(self):
        with self.assertRaises(HTTPException) as invalid_jd:
            result_for([assessment("Kubernetes", "Deploy Kubernetes", "not_evidenced")], [])
        self.assertEqual(invalid_jd.exception.status_code, 502)
        with self.assertRaises(HTTPException) as invalid_resume:
            result_for([assessment("pytest", "Write pytest tests", "demonstrated", "Wrote tests with pytest.")], [])
        self.assertEqual(invalid_resume.exception.status_code, 502)

    def test_empty_requirement_set_requests_a_better_jd(self):
        with self.assertRaises(JobDescriptionUnavailable):
            result_for([], [])
