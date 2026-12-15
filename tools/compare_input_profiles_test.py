import unittest
from compare_input_profiles import summarize
def fixture():
    return [dict(profile=p,repeat=i,verdict="PASS_STATIC_PORTRAIT_CONTROL_ONLY",fps=20,
                 p95Ms=35,unknown=0,size={"width":640,"height":480},
                 decodedSize={"width":640,"height":480},backend="CPU",
                 inputSha256="clip",applicationSha256="app",platform={"os":"test"})
            for p in ("native","480","360") for i in (1,2,3)]
class ComparisonTests(unittest.TestCase):
    def test_matched_comparison_requires_review(self):
        r=summarize(fixture())
        self.assertEqual(r["verdict"],"REVIEW_REQUIRED")
        self.assertEqual(r["summary"]["native"]["successful"],3)
    def test_failed_attempt_not_erased(self):
        rows=fixture()
        rows[-1]["verdict"]="FAIL_FUNCTIONAL_CONTROL"
        r=summarize(rows)
        self.assertEqual(r["verdict"],"BLOCKED_OR_FAILED")
        self.assertEqual(r["summary"]["360"]["successful"],2)
        self.assertEqual(len(r["runs"]),9)
    def test_mismatch_blocks(self):
        rows=fixture()
        rows[-1]["inputSha256"]="different"
        self.assertEqual(summarize(rows)["verdict"],"BLOCKED_OR_FAILED")
if __name__=="__main__":
    unittest.main()
