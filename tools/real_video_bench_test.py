import unittest
from real_video_bench import allowed_request, summarize, negative_control, positive_control, apply_control

class BenchTests(unittest.TestCase):
    def raw(self):
        return {
            "visionEvidence": {"source":"video", "inferenceDelegate":"CPU",
                               "calibrationValidAtEnd":False},
            "observationMetrics": {"frames":40,"durationMs":{"unknown":1200},
                                   "observations":{"unknown":40},"reasons":{"no_face":40}},
            "pipelineMetrics":{"processedFrames":40},
            "calibration":{"validSamples":0},
            "events":[{"private":"not exported"}]
        }
    def test_summary_and_negative_control(self):
        r=summarize(self.raw(),"replay","CPU","abc",2)
        self.assertEqual(r["observedUnknownFraction"],1)
        self.assertNotIn("events",r)
        negative_control(r)
        self.assertEqual(r["verdict"],"PASS_NO_FACE_CONTROL_ONLY")
    def test_false_observation_fails(self):
        d=self.raw()
        d["observationMetrics"]["observations"]["forward"]=1
        with self.assertRaises(ValueError):
            negative_control(summarize(d,"replay","CPU","abc",2))
    def test_missing_data_fails(self):
        d=self.raw()
        d["pipelineMetrics"]["processedFrames"]=0
        with self.assertRaises(ValueError):
            summarize(d,"replay","CPU","abc",2)
    def test_source_mismatch_fails(self):
        with self.assertRaises(ValueError):
            summarize(self.raw(),"virtual-camera","CPU","abc",2)
    def test_positive_control_requires_valid_reference_and_forward(self):
        r=summarize(self.raw(),"replay","CPU","abc",2)
        with self.assertRaises(ValueError):
            positive_control(r)
        r["calibrationValidAtEnd"]=True
        r["observations"]["observations"]["forward"]=25
        r["observations"]["calibratedMs"]=1200
        positive_control(r)
        self.assertEqual(r["verdict"],"PASS_STATIC_PORTRAIT_CONTROL_ONLY")

    def test_failed_control_preserves_measurements(self):
        r=summarize(self.raw(),"replay","CPU","abc",2)
        result=apply_control(r, positive=True)
        self.assertEqual(result["verdict"],"FAIL_FUNCTIONAL_CONTROL")
        self.assertEqual(result["controlFailure"],"Static portrait calibration failed")
        self.assertEqual(result["observations"]["frames"],40)
        self.assertEqual(result["pipeline"]["processedFrames"],40)
        self.assertEqual(result["calibration"]["validSamples"],0)

    def test_allowlist(self):
        origin="http://127.0.0.1:8000"
        self.assertTrue(allowed_request(origin+"/DMS.html","GET",origin))
        self.assertTrue(allowed_request("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs","GET",origin))
        self.assertFalse(allowed_request("https://example.com/","GET",origin))
        self.assertFalse(allowed_request(origin+"/DMS.html","POST",origin))

if __name__=="__main__":
    unittest.main()
