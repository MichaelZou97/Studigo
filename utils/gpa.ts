import { Course } from '../types';

/**
 * Converts a percentage grade to a 4.0 scale GPA point.
 * Standard mapping:
 * 93-100: 4.0 (A)
 * 90-92: 3.7 (A-)
 * 87-89: 3.3 (B+)
 * 83-86: 3.0 (B)
 * 80-82: 2.7 (B-)
 * 77-79: 2.3 (C+)
 * 73-76: 2.0 (C)
 * 70-72: 1.7 (C-)
 * 60-69: 1.0 (D)
 * <60: 0.0 (F)
 */
export const calculateGpaPoint = (percent: number, maxGpa: number = 4): number => {
  let point = 0.0;
  if (percent >= 93) point = 4.0;
  else if (percent >= 90) point = 3.7;
  else if (percent >= 87) point = 3.3;
  else if (percent >= 83) point = 3.0;
  else if (percent >= 80) point = 2.7;
  else if (percent >= 77) point = 2.3;
  else if (percent >= 73) point = 2.0;
  else if (percent >= 70) point = 1.7;
  else if (percent >= 60) point = 1.0;
  else point = 0.0;

  // Simple scaling if user changes max GPA from default 4
  if (maxGpa !== 4) {
    return (point / 4) * maxGpa;
  }
  return point;
};

export const calculateCumulativeGPA = (courses: Course[], maxGpa: number = 4): number => {
  if (courses.length === 0) return 0;

  let totalPoints = 0;
  let totalCredits = 0;

  courses.forEach(course => {
    const points = calculateGpaPoint(course.gradePercent, maxGpa);
    totalPoints += points * course.credits;
    totalCredits += course.credits;
  });

  return totalCredits === 0 ? 0 : Number((totalPoints / totalCredits).toFixed(2));
};

export const getSemesterStats = (courses: Course[], maxGpa: number = 4): { semester: string, gpa: number, credits: number }[] => {
  const groups: Record<string, Course[]> = {};
  
  courses.forEach(c => {
    if (!groups[c.semester]) groups[c.semester] = [];
    groups[c.semester].push(c);
  });

  return Object.keys(groups).map(sem => ({
    semester: sem,
    gpa: calculateCumulativeGPA(groups[sem], maxGpa),
    credits: groups[sem].reduce((sum, c) => sum + c.credits, 0)
  })).sort((a, b) => {
    // Basic sort to put Fall before Spring if same year, or simply by string for now
    return b.semester.localeCompare(a.semester); 
  });
};