export type Likert = 0 | 1 | 2 | 3;

export type ScreeningQuestion = {
  id: string;
  text: string;
};

export type ScreeningTestId = 'phq9' | 'gad7';

export type Band = 'minimal' | 'mild' | 'moderate' | 'moderately_severe' | 'severe';

export type ScreeningTest = {
  id: ScreeningTestId;
  title: string;
  subtitle: string;
  questions: ScreeningQuestion[];
  bandRanges: Array<{ min: number; max: number; band: Band }>;
};

const PHQ9_QUESTIONS: ScreeningQuestion[] = [
  { id: 'interest', text: 'Little interest or pleasure in doing things' },
  { id: 'down', text: 'Feeling down, depressed, or hopeless' },
  { id: 'sleep', text: 'Trouble falling or staying asleep, or sleeping too much' },
  { id: 'energy', text: 'Feeling tired or having little energy' },
  { id: 'appetite', text: 'Poor appetite or overeating' },
  { id: 'selfworth', text: 'Feeling bad about yourself, or that you are a failure or have let yourself or your family down' },
  { id: 'focus', text: 'Trouble concentrating on things, such as reading the newspaper or watching television' },
  { id: 'movement', text: 'Moving or speaking so slowly that people notice, or being fidgety/restless' },
  { id: 'selfharm', text: 'Thoughts that you would be better off dead, or thoughts of hurting yourself in some way' },
];

const GAD7_QUESTIONS: ScreeningQuestion[] = [
  { id: 'nervous', text: 'Feeling nervous, anxious, or on edge' },
  { id: 'control', text: 'Not being able to stop or control worrying' },
  { id: 'worry', text: 'Worrying too much about different things' },
  { id: 'relax', text: 'Trouble relaxing' },
  { id: 'restless', text: 'Being so restless that it is hard to sit still' },
  { id: 'irritable', text: 'Becoming easily annoyed or irritable' },
  { id: 'afraid', text: 'Feeling afraid as if something awful might happen' },
];

export const screeningTests: ScreeningTest[] = [
  {
    id: 'phq9',
    title: 'PHQ-9 check-in',
    subtitle: 'Depression symptom screening (past 2 weeks)',
    questions: PHQ9_QUESTIONS,
    bandRanges: [
      { min: 0, max: 4, band: 'minimal' },
      { min: 5, max: 9, band: 'mild' },
      { min: 10, max: 14, band: 'moderate' },
      { min: 15, max: 19, band: 'moderately_severe' },
      { min: 20, max: 27, band: 'severe' },
    ],
  },
  {
    id: 'gad7',
    title: 'GAD-7 check-in',
    subtitle: 'Anxiety symptom screening (past 2 weeks)',
    questions: GAD7_QUESTIONS,
    bandRanges: [
      { min: 0, max: 4, band: 'minimal' },
      { min: 5, max: 9, band: 'mild' },
      { min: 10, max: 14, band: 'moderate' },
      { min: 15, max: 21, band: 'severe' },
    ],
  },
];

export function getScreeningTest(id: ScreeningTestId): ScreeningTest {
  return screeningTests.find((test) => test.id === id) ?? screeningTests[0];
}

export const likertLabels: { value: Likert; label: string }[] = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
];

export function totalScore(answers: Likert[]): number {
  return answers.reduce<number>((sum, v) => sum + v, 0);
}

export function bandForScore(testId: ScreeningTestId, score: number): Band {
  const test = getScreeningTest(testId);
  const match = test.bandRanges.find((range) => score >= range.min && score <= range.max);
  return match?.band ?? 'severe';
}

export function bandGuidance(testId: ScreeningTestId, band: Band): { title: string; body: string[] } {
  const label = testId === 'phq9' ? 'PHQ-9' : 'GAD-7';
  switch (band) {
    case 'minimal':
      return {
        title: `${label}: minimal range`,
        body: [
          'Your responses fall in the low range for this screening snapshot.',
          'Keep healthy routines and repeat the check-in if symptoms change.',
        ],
      };
    case 'mild':
      return {
        title: `${label}: mild range`,
        body: [
          'Some symptoms are present. Consider regular sleep, movement, and social support.',
          'If these symptoms continue for more than a few weeks, professional guidance can help.',
        ],
      };
    case 'moderate':
      return {
        title: `${label}: moderate range`,
        body: [
          'Symptoms appear clinically meaningful in this screening.',
          'Consider talking to a qualified mental health professional for a fuller assessment.',
        ],
      };
    case 'moderately_severe':
      return {
        title: `${label}: moderately severe range`,
        body: [
          'This screening suggests a higher symptom burden right now.',
          'Please prioritize support from a clinician soon, especially if daily functioning is affected.',
        ],
      };
    case 'severe':
    default:
      return {
        title: `${label}: severe range`,
        body: [
          'This result indicates high symptom burden and needs timely professional support.',
          'If you might act on self-harm thoughts, contact emergency or crisis services immediately.',
        ],
      };
  }
}
