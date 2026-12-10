export type Semester = "HKI" | "HKII" | "CN";
export type ActiveStatus = "active" | "inactive";
export type Gender = "Nam" | "Nữ";

export interface Grade {
  _id: string;
  gradeName: string;
  gradeCode?: string;
  description?: string;
  schoolYear: string;
  classes?: (string | ClassRoom)[];
  periods?: (string | Period)[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Subject {
  _id: string;
  subjectName: string;
  subjectCode: string;
  primarySubject: number;
  grade?: string | Grade | null;
  description?: string;
  gradeLevels?: number[];
  departmentID?: string | Department | null;
  periods?: (string | Period)[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Department {
  _id: string;
  name: string;
  description?: string;
  head?: string | Teacher | null;
  teachers?: (string | Teacher)[];
  subjects?: (string | Subject)[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Period {
  _id: string;
  lessonCount: number;
  subject: string | Subject;
  grade: string | Grade;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScoreType {
  _id: string;
  name: "ORAL" | "15MIN" | "45MIN" | "FINAL";
  displayName: string;
  defaultCoefficient: number;
  semester: Semester;
  status: ActiveStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface ConductSetting {
  _id: string;
  name: "EXCELLENT" | "GOOD" | "AVERAGE" | "BELOW_AVERAGE";
  displayName: string;
  semester: Semester;
  status: ActiveStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface TeacherTimetableSlot {
  _id?: string;
  dayOfWeek: string;
  lesson: number;
  classId?: string | { _id: string; className: string };
  subjectId?: string | { _id: string; subjectName: string; subjectCode?: string };
}

export interface Teacher {
  _id: string;
  teacherCode: string;
  fullName: string;
  dob?: string;
  gender: Gender;
  address?: string;
  phone?: string;
  email?: string;
  subjectSpecialty?: (string | Subject)[];
  homeroomClass?: string | ClassRoom | null;
  teachingClasses?: (string | ClassRoom)[];
  departments?: string | Department | null;
  active: ActiveStatus;
  timetable?: TeacherTimetableSlot[];
  educationLevel?: string;
  workingYear?: number;
  achievements?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassTeacherAssignment {
  _id?: string;
  teacher: string | Teacher;
  subjects: (string | Subject)[];
}

export interface TimetableLesson {
  _id?: string;
  dayOfWeek: "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | string;
  lesson: number;
  subjectId?: string | { _id: string; subjectName: string; subjectCode?: string };
  teacherId?: string | { _id: string; fullName: string; teacherCode?: string };
}

export interface Timetable {
  _id: string;
  classId: string | { _id: string; className: string; schoolYear?: string };
  gradeId: string | { _id: string; gradeName: string };
  timetable: TimetableLesson[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassRoom {
  _id: string;
  className: string;
  schoolYear: string;
  homeroomTeacher?: string | Teacher | null;
  students?: (string | Student)[];
  teachers?: ClassTeacherAssignment[];
  grade?: string | Grade | null;
  timetable?: TimetableLesson[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ParentInfo {
  _id?: string;
  name?: string;
  phone?: string;
  email?: string;
  occupation?: string;
}

export interface StudyHistoryItem {
  _id?: string;
  classId?: string | { _id: string; className: string; schoolYear?: string };
  schoolYear?: string;
  result?: string;
}

export interface StudentScoreItem {
  _id: string;
  subjectId?: string | { _id: string; subjectName: string; subjectCode?: string };
  scoreTypeId?: string | ScoreType;
  score: number | null;
}

export interface StudentConductItem {
  _id?: string;
  conduct?: string | ConductSetting;
}

export interface StudentResultItem {
  _id?: string;
  semester: Semester;
  class?: string | { _id: string; className: string; schoolYear?: string };
  averageScore: number;
  subject?: string | { _id: string; subjectName: string; subjectCode?: string };
}

export interface StudentSummaryItem {
  _id?: string;
  gpa: number;
  semester: Semester;
  class?: string | { _id: string; className: string; schoolYear?: string };
  conduct?: string;
  academicAbility?: "Yếu" | "Trung bình" | "Khá" | "Giỏi" | string;
}

export interface Student {
  _id: string;
  studentCode: string;
  fullName: string;
  dob?: string;
  gender: Gender;
  address?: string;
  phone?: string;
  email?: string;
  admissionYear?: number;
  currentClass?: string | ClassRoom | null;
  active: ActiveStatus;
  studyHistory?: StudyHistoryItem[];
  scores?: StudentScoreItem[];
  conducts?: StudentConductItem[];
  results?: StudentResultItem[];
  summarys?: StudentSummaryItem[];
  rewards?: string[];
  disciplines?: string[];
  parents?: ParentInfo[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassScoreCell {
  scoreId: string;
  subjectId: string;
  scoreTypeId: string;
  scoreTypeName: string;
  scoreTypeDisplayName: string;
  coefficient: number;
  semester: string;
  score: number | null;
}

export interface ClassSubjectStudentRow {
  studentId: string;
  studentCode: string;
  fullName: string;
  gender: string;
  dob?: string;
  scores: ClassScoreCell[];
}

export interface ClassStudentWithConductRow {
  _id: string;
  studentCode: string;
  fullName: string;
  gender: Gender;
  dob?: string;
  admissionYear?: number;
  active: ActiveStatus;
  scores: {
    scoreId: string;
    subject: { _id: string; subjectName?: string; subjectCode?: string };
    scoreType: {
      _id: string;
      name?: string;
      displayName?: string;
      coefficient?: number;
      semester?: Semester;
    };
    score: number | null;
  }[];
  conducts: {
    _id: string;
    conductSetting: {
      _id: string;
      name: string;
      displayName: string;
      semester: Semester;
    } | null;
  }[];
}

export interface ClassStudentsConductsResponse {
  classId: string;
  className: string;
  schoolYear: string;
  totalStudents: number;
  students: ClassStudentWithConductRow[];
}

export interface TeacherAvailabilityResponse {
  teacherId: string;
  teacherName: string;
  teacherCode: string;
  totalBusySlots: number;
  conflicts: { dayOfWeek: string; lesson: number }[];
}

export interface ClassSubjectScoresResponse {
  className: string;
  schoolYear: string;
  subject: {
    subjectId: string;
    subjectName: string;
    subjectCode: string;
  };
  scoreTypes: {
    scoreTypeId: string;
    name: string;
    displayName: string;
    coefficient: number;
    semester: string;
  }[];
  students: ClassSubjectStudentRow[];
  totalStudents: number;
}
