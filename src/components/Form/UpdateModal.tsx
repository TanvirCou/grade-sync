'use client';
import { Class } from '@prisma/client';
import dynamic from 'next/dynamic';
import { Pencil } from 'lucide-react';
import Overlay from '@/components/ui/Overlay';
import { useState } from 'react';

const FormLoading = () => (
  <p className="py-12 text-center text-muted">Loading form</p>
);

const TeacherForm = dynamic(() => import('./TeacherForm'), {
  loading: FormLoading,
});

const StudentForm = dynamic(() => import('./StudentForm'), {
  loading: FormLoading,
});

const SubjectForm = dynamic(() => import('./SubjectForm'), {
  loading: FormLoading,
});

const ClassForm = dynamic(() => import('./ClassForm'), {
  loading: FormLoading,
});

const ExamForm = dynamic(() => import('./ExamForm'), {
  loading: FormLoading,
});

const AssignmentForm = dynamic(() => import('./AssignmentForm'), {
  loading: FormLoading,
});

const AnnouncementForm = dynamic(() => import('./AnnouncementForm'), {
  loading: FormLoading,
});

const ParentForm = dynamic(() => import('./ParentForm'), {
  loading: FormLoading,
});

const LessonForm = dynamic(() => import('./LessonForm'), {
  loading: FormLoading,
});

const EventForm = dynamic(() => import('./EventForm'), {
  loading: FormLoading,
});

const ResultForm = dynamic(() => import('./ResultForm'), {
  loading: FormLoading,
});

const AttendanceForm = dynamic(() => import('./AttendanceForm'), {
  loading: FormLoading,
});

type TableProps =
  | 'teacher'
  | 'student'
  | 'parent'
  | 'subject'
  | 'class'
  | 'lesson'
  | 'exam'
  | 'assignment'
  | 'result'
  | 'attendance'
  | 'event'
  | 'announcement';

type TeachersDataProps = {
  name: string;
  id: string;
  surname: string;
};

type ClassGradesProps = {
  id: number;
  level: number;
};

type SubjectsProps = {
  id: number;
  name: string;
};

type StudentGradesProps = {
  id: number;
  level: number;
};

type StudentClassesProps = Class & {
  _count: {
    students: number;
  };
};

type LessonsProps = {
  name: string;
  id: number;
};

type ClassProps = { name: string; id: number };

type ExamProps = {
  id: number;
  title: string;
};

type AssignmentProps = {
  id: number;
  title: string;
};

type UpdateModalProps = {
  table: TableProps;
  data?: any;
  id?: number;
  teachersData?: TeachersDataProps[];
  classGrades?: ClassGradesProps[];
  subjects?: SubjectsProps[];
  studentGrades?: StudentGradesProps[];
  studentClasses?: StudentClassesProps[];
  lessons?: LessonsProps[];
  classes?: ClassProps[];
  exams?: ExamProps[];
  assignments?: AssignmentProps[];
};

const UpdateModal = ({
  table,
  data,
  teachersData,
  classGrades,
  subjects,
  studentGrades,
  studentClasses,
  lessons,
  classes,
  exams,
  assignments,
}: UpdateModalProps) => {
  const [open, setOpen] = useState(false);

  const title = `Edit ${table}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="icon-btn"
        aria-label={title}
      >
        <Pencil size={16} />
      </button>

      {open && (
        <Overlay title={title} variant="sheet" onClose={() => setOpen(false)}>
          {table === 'teacher' && (
            <TeacherForm
              type="update"
              data={data}
              setOpen={setOpen}
              subjects={subjects}
            />
          )}
          {table === 'student' && (
            <StudentForm
              type="update"
              data={data}
              setOpen={setOpen}
              studentGrades={studentGrades}
              studentClasses={studentClasses}
            />
          )}
          {table === 'subject' && (
            <SubjectForm
              type="update"
              data={data}
              setOpen={setOpen}
              teachersData={teachersData}
            />
          )}
          {table === 'class' && (
            <ClassForm
              type="update"
              data={data}
              setOpen={setOpen}
              teachersData={teachersData}
              classGrades={classGrades}
            />
          )}
          {table === 'exam' && (
            <ExamForm
              type="update"
              data={data}
              setOpen={setOpen}
              lessons={lessons}
            />
          )}
          {table === 'assignment' && (
            <AssignmentForm
              type="update"
              data={data}
              setOpen={setOpen}
              lessons={lessons}
            />
          )}
          {table === 'announcement' && (
            <AnnouncementForm
              type="update"
              data={data}
              setOpen={setOpen}
              classes={classes}
            />
          )}
          {table === 'parent' && (
            <ParentForm type="update" data={data} setOpen={setOpen} />
          )}
          {table === 'lesson' && (
            <LessonForm
              type="update"
              data={data}
              setOpen={setOpen}
              subjects={subjects}
              classes={classes}
              teachersData={teachersData}
            />
          )}
          {table === 'event' && (
            <EventForm
              type="update"
              data={data}
              setOpen={setOpen}
              classes={classes}
            />
          )}
          {table === 'result' && (
            <ResultForm
              type="update"
              data={data}
              setOpen={setOpen}
              exams={exams}
              assignments={assignments}
            />
          )}
          {table === 'attendance' && (
            <AttendanceForm
              type="update"
              data={data}
              setOpen={setOpen}
              lessons={lessons}
            />
          )}
        </Overlay>
      )}
    </>
  );
};

export default UpdateModal;
