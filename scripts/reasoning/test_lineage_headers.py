import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

import lineage_headers as headers


class SourceCheck(unittest.TestCase):
    def test_unrelated_interval_on_the_same_row(self):
        result = {"measure": "hazard-ratio"}
        self.assertFalse(headers.applies("Survival probabilities (95% CI)", result))
        self.assertTrue(headers.applies("Hazard ratio (95% CI)", result))

    def test_quote_must_be_in_the_same_table_above_this_row(self):
        xml = ET.fromstring("""<article><body><table-wrap><label>Table 1</label>
            <table><thead><tr><th>Group</th><th>HR (95% CI)</th></tr></thead>
            <tbody><tr><td>A</td><td>0.7 (0.5–0.9)</td></tr></tbody></table>
            </table-wrap></body></article>""")
        source = dict(section="full-text", location="Table 1",
                      url="https://pmc.ncbi.nlm.nih.gov/articles/PMC1/", text="A | 0.7 (0.5–0.9)")
        with patch.object(headers, "article", return_value=(xml, "fixture")):
            actual = headers.evidence("1", {"source": source})
            self.assertEqual(actual["headers"], ["HR (95% CI)"])
            with self.assertRaises(ValueError):
                headers.verify({**actual, "headers": ["HR (90% CI)"]}, actual)
            for change in [dict(location="Table 2"), dict(text="A | 0.8 (0.5–0.9)")]:
                self.assertIsNone(headers.evidence("1", {"source": {**source, **change}}))
            xml.findall(".//th")[-1].text = "HR (CI)"
            self.assertIsNone(headers.evidence("1", {"source": source}))


if __name__ == "__main__":
    unittest.main()
