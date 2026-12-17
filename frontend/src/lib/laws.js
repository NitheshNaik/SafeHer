export const CATEGORIES = ["Home", "Work", "Public and online", "Property", "Health", "Police and courts"];

export const LAWS = [
  {
    category: "Home",
    title: "Protection from domestic violence",
    law: "Protection of Women from Domestic Violence Act, 2005",
    summary:
      "Covers physical, emotional, verbal, sexual and economic abuse by a partner or family member in a shared home, including live-in relationships in the nature of marriage.",
    actions: [
      "Ask a magistrate for a protection order, the right to stay in the home, money for expenses, or temporary custody of children.",
      "Apply yourself, or through a Protection Officer. Call 181 to find one near you.",
    ],
  },
  {
    category: "Home",
    title: "Cruelty by a husband or in-laws",
    law: "Bharatiya Nyaya Sanhita, 2023, section 85 (earlier IPC 498A)",
    summary:
      "Cruelty by a husband or his relatives, including harassment for dowry, is a crime with up to three years in prison and a fine.",
    actions: ["Report it at a police station, or at a women's police station if your city has one."],
  },
  {
    category: "Home",
    title: "Dowry is illegal",
    law: "Dowry Prohibition Act, 1961",
    summary: "Giving, taking or demanding dowry is an offence, before, during or after the wedding.",
    actions: ["Keep messages, bank records and lists of gifts. They are useful evidence."],
  },
  {
    category: "Work",
    title: "Sexual harassment at work",
    law: "Sexual Harassment of Women at Workplace (POSH) Act, 2013",
    summary:
      "Every workplace with ten or more employees must have an Internal Committee. The law also covers interns, contract staff, domestic workers and visitors.",
    actions: [
      "Complain in writing within three months of the incident. The committee can extend this by up to three more.",
      "In a smaller workplace, or if your complaint is about the employer, go to the Local Committee in your district.",
    ],
  },
  {
    category: "Work",
    title: "Paid maternity leave",
    law: "Code on Social Security, 2020, chapter VI (earlier the Maternity Benefit Act, 1961)",
    summary:
      "Up to 26 weeks of paid leave for your first two children, and 12 weeks after that, if you worked at least 80 days in the 12 months before your due date.",
    actions: ["Tell your employer in writing. They can't dismiss you for taking this leave."],
  },
  {
    category: "Work",
    title: "Equal pay for the same work",
    law: "Code on Wages, 2019 (earlier the Equal Remuneration Act, 1976)",
    summary:
      "Employers can't pay less, or set worse conditions when hiring, because of gender where the work is the same or similar.",
    actions: ["Raise it with your employer in writing first, then with the labour department in your state."],
  },
  {
    category: "Public and online",
    title: "Stalking, voyeurism and sexual harassment",
    law: "Bharatiya Nyaya Sanhita, 2023, sections 75, 77 and 78",
    summary:
      "Following you, contacting you again and again after you've said no, tracking what you do online, making sexual remarks, and watching or recording you in private are all crimes.",
    actions: ["Save screenshots, call logs, dates and places.", "Report it at any police station, or call 112."],
  },
  {
    category: "Public and online",
    title: "Private photos shared without consent",
    law: "Information Technology Act, 2000, sections 66E and 67",
    summary:
      "Capturing or sharing private images without consent is a crime. It doesn't matter if you agreed to the photo being taken.",
    actions: [
      "Save links and screenshots before anything is removed.",
      "Report it at cybercrime.gov.in, which lets you report crimes against women and children anonymously.",
    ],
  },
  {
    category: "Property",
    title: "Equal share in family property",
    law: "Hindu Succession Act, 1956, as amended in 2005",
    summary:
      "A daughter has the same right by birth in joint family property as a son, married or not. This Act applies to Hindus, Buddhists, Jains and Sikhs. Other communities have their own laws.",
    actions: ["A free legal aid lawyer can explain which law applies to you. Call 15100."],
  },
  {
    category: "Health",
    title: "Access to safe abortion",
    law: "Medical Termination of Pregnancy Act, 1971, as amended in 2021",
    summary:
      "A registered doctor can provide an abortion up to 20 weeks on the grounds set out in the law, and up to 24 weeks for certain groups, including survivors of rape. Married or not, the law applies to you.",
    actions: [
      "If you are an adult, only your own consent is needed.",
      "The clinic must keep your identity confidential.",
    ],
  },
  {
    category: "Police and courts",
    title: "File a complaint at any police station",
    law: "Bharatiya Nagarik Suraksha Sanhita, 2023, section 173",
    summary:
      "Police must register a serious (cognisable) offence wherever it happened. This is called a Zero FIR, and it is then passed to the right station.",
    actions: [
      "Ask for a copy of the FIR. It is free.",
      "If the station refuses, send your complaint in writing to the Superintendent of Police.",
    ],
  },
  {
    category: "Police and courts",
    title: "Rules for arresting a woman",
    law: "Bharatiya Nagarik Suraksha Sanhita, 2023, section 43",
    summary:
      "Except in exceptional circumstances, a woman can't be arrested after sunset or before sunrise. Even then, a woman officer needs a magistrate's permission first.",
    actions: ["You have the right to know why you're being arrested, and to have someone you choose told about it."],
  },
  {
    category: "Police and courts",
    title: "Free legal aid",
    law: "Legal Services Authorities Act, 1987, section 12",
    summary: "Every woman is entitled to free legal services, whatever her income.",
    actions: ["Call 15100, or visit the legal services authority at your district court."],
  },
];

export function searchLaws(query, category) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return LAWS.filter((item) => {
    if (category && item.category !== category) return false;
    const text = [item.category, item.title, item.law, item.summary, ...item.actions].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
