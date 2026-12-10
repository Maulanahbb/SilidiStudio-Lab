import unittest
from production import split_frames, validate_words, validate_captions


class ProductionTests(unittest.TestCase):
    def test_partitions(self):
        for total in (1, 5, 6, 7, 1744):
            for count in (1, 2, 6):
                parts = split_frames(total, count)
                flat = [f for p in parts for f in range(p["start"], p["end"]+1)]
                self.assertEqual(flat, list(range(1, total+1)))
                self.assertLessEqual(max(p["end"]-p["start"] for p in parts)-
                                     min(p["end"]-p["start"] for p in parts), 1)

    def test_invalid_partition(self):
        for total, count in ((0, 1), (8, 0), (8, 7)):
            with self.assertRaises(ValueError):
                split_frames(total, count)

    def test_word_and_caption_coverage(self):
        story = {"shots": [{"vo": "satu dua"}]}
        words = {"duration": 1, "words": [
            {"shot": 0, "text": "satu", "t0": 0.1, "t1": 0.4},
            {"shot": 0, "text": "dua", "t0": 0.5, "t1": 0.9}]}
        validate_words(story, words)
        validate_captions(words, [{"text": "satu dua", "f0": 4, "f1": 29}], 35)
        with self.assertRaises(SystemExit):
            validate_captions(words, [{"text": "satu", "f0": 4, "f1": 29}], 35)
        with self.assertRaises(SystemExit):
            validate_captions(words, [{"text": "satu", "f0": 4, "f1": 20},
                                     {"text": "dua", "f0": 19, "f1": 29}], 35)
        with self.assertRaises(SystemExit):
            validate_captions(words, [{"text": "satu dua", "f0": 4, "f1": 36}], 35)
        words["words"][1]["t0"] = 0.05
        with self.assertRaises(SystemExit):
            validate_words(story, words)


if __name__ == "__main__":
    unittest.main()
