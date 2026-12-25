import unittest

from data_scripts.export_json import (
    buckwalter_to_arabic,
    is_verb_subject_suffix,
    parse_word_hint,
)


class ExportJsonTests(unittest.TestCase):
    def test_buckwalter_to_arabic(self):
        self.assertEqual(buckwalter_to_arabic("kyl"), "كيل")
        self.assertEqual(buckwalter_to_arabic("wqy"), "وقي")
        self.assertEqual(buckwalter_to_arabic("Alh"), "أله")

    def test_verb_subject_suffix_3mp_not_labeled_as_them(self):
        # 83:2:3 اكْتَالُوا -> subject suffix -ū (wA@), not object -hum
        tokens = [
            ("{kotaAlu", "V", "STEM|POS:V|PERF|(VIII)|LEM:{kotaAlu|ROOT:kyl|3MP"),
            ("wA@", "PRON", "SUFFIX|PRON:3MP"),
        ]
        hint = parse_word_hint(tokens)
        self.assertEqual(hint["grammar"], "Verb · Form VIII · past · 3rd masc. pl.")
        self.assertEqual(hint["arRoot"], "كيل")

    def test_verb_subject_suffix_3mp_imperfect_not_labeled_as_them(self):
        # 83:2:6 يَسْتَوْفُونَ -> subject suffix -ūna (wna), not object -hum
        tokens = [
            ("ya", "V", "PREFIX|ya+"),
            ("sotawofu", "V", "STEM|POS:V|IMPF|(X)|LEM:sotawofaY|ROOT:wfy|3MP"),
            ("wna", "PRON", "SUFFIX|PRON:3MP"),
        ]
        hint = parse_word_hint(tokens)
        self.assertNotIn("suffix:", hint["grammar"])
        self.assertIn("3rd masc. pl.", hint["grammar"])

    def test_attached_object_pronoun_3mp_is_labeled(self):
        # Preposition/noun + -hum (humo) -> suffix: -hum (them)
        tokens = [
            ("EalaY", "P", "STEM|POS:P|LEM:EalaY"),
            ("himo", "PRON", "SUFFIX|PRON:3MP"),
        ]
        hint = parse_word_hint(tokens)
        self.assertEqual(hint["grammar"], "Preposition · suffix: -hum (them)")

    def test_verb_with_1p_subject_and_3mp_object(self):
        # e.g. زِدْنَاهُمْ: 1st pl. subject -nā skipped, 3rd masc. pl. object -hum kept
        tokens = [
            ("zido", "V", "STEM|POS:V|PERF|LEM:zaAda|ROOT:zyd|1P"),
            ("naA", "PRON", "SUFFIX|PRON:1P"),
            ("humo", "PRON", "SUFFIX|PRON:3MP"),
        ]
        hint = parse_word_hint(tokens)
        self.assertEqual(
            hint["grammar"],
            "Verb · past · 1st pl. · suffix: -hum (them)",
        )

    def test_rootless_demonstrative_and_initials(self):
        # 2:2:1 ذَٰلِكَ
        dem = parse_word_hint([
            ("*a`lika", "DEM", "STEM|POS:DEM|LEM:*a`lik|MS"),
        ])
        self.assertEqual(dem["grammar"], "Demonstrative · masc. sing.")
        self.assertEqual(dem["lem"], "*a`lik")
        self.assertNotIn("bw", dem)

        # 2:1:1 الم
        inl = parse_word_hint([
            ("Al^m^", "INL", "STEM|POS:INL|LEM:Al^m^"),
        ])
        self.assertEqual(inl["grammar"], "Initials")
        self.assertEqual(inl["tag"], "INL")

    def test_is_verb_subject_suffix_cases(self):
        self.assertTrue(is_verb_subject_suffix("PRON:3MP", "wA@", "V", "3rd masc. pl."))
        self.assertFalse(is_verb_subject_suffix("PRON:3MP", "hum", "P", None))
        self.assertTrue(is_verb_subject_suffix("PRON:2MP", "tum", "V", "2nd masc. pl."))
        self.assertFalse(is_verb_subject_suffix("PRON:2MP", "kum", "V", "3rd masc. sing."))
        self.assertTrue(is_verb_subject_suffix("PRON:1S", "tu", "V", "1st sing."))
        self.assertFalse(is_verb_subject_suffix("PRON:1S", "niY", "V", "3rd masc. sing."))


if __name__ == "__main__":
    unittest.main()
