import { describe, expect, it } from "vitest";
import { enrolmentLabel, enrolmentWord } from "./enrolment";

describe("enrolment wording", () => {
  it("names the population the number counts", () => {
    expect(enrolmentLabel(1581, "randomised")).toBe("1,581 randomised");
    expect(enrolmentLabel(2031)).toBe("2,031 enrolled");
    expect(enrolmentWord("analysed")).toBe("analysed");
    expect(enrolmentWord("nonsense")).toBe("enrolled");
  });
});

it("labels matching registry estimates without relabelling reported populations", () => {
  const rows = [{ nct: "A", enrolment: 141, enrolmentType: "ESTIMATED" }, { nct: "B", enrolment: 141, enrolmentType: "ACTUAL" }];
  expect(enrolmentLabel(141, "registry", rows, "A")).toBe("141 planned");
  expect(enrolmentLabel(141, "registry", rows, "B")).toBe("141 enrolled");
  expect(enrolmentLabel(141, "treated", rows, "A")).toBe("141 treated");
  expect(enrolmentLabel(140, "registry", rows, "A")).toBe("140 enrolled");
  expect(enrolmentLabel(1609, "registry", [{ enrolment: 1609, enrolmentType: "ESTIMATED" }])).toBe("1,609 planned");
});
