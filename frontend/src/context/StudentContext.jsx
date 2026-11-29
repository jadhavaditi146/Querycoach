import { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { StudentContext } from './useStudent';

export function StudentProvider({ children }) {
  const [students, setStudents] = useState([{ id: 1, name: 'Default Student' }]);
  const [studentId, setStudentId] = useState(() => {
    const saved = localStorage.getItem('querycoach_student_id');
    const parsed = parseInt(saved, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  });
  const [loadingStudents, setLoadingStudents] = useState(true);

  const reloadStudents = useCallback(async () => {
    try {
      const data = await api.listStudents();
      if (Array.isArray(data.students) && data.students.length > 0) {
        setStudents(data.students);
        setStudentId((prev) => {
          const exists = data.students.some((s) => s.id === prev);
          return exists ? prev : data.students[0].id;
        });
      }
    } catch {
      // Keep fallback default student if backend is starting
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.listStudents();
        if (!active) return;
        if (Array.isArray(data.students) && data.students.length > 0) {
          setStudents(data.students);
          setStudentId((prev) => {
            const exists = data.students.some((s) => s.id === prev);
            return exists ? prev : data.students[0].id;
          });
        }
      } catch {
        // Keep fallback default student if backend is starting
      } finally {
        if (active) {
          setLoadingStudents(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const selectStudent = useCallback((id) => {
    setStudentId(id);
    localStorage.setItem('querycoach_student_id', String(id));
  }, []);

  const createStudent = useCallback(async (name) => {
    const data = await api.createStudent(name);
    if (data?.student) {
      setStudents((prev) => [...prev, data.student]);
      selectStudent(data.student.id);
    }
    return data?.student;
  }, [selectStudent]);

  const activeStudent = students.find((s) => s.id === studentId) || students[0];

  return (
    <StudentContext.Provider
      value={{
        students,
        studentId: activeStudent?.id || 1,
        activeStudent,
        loadingStudents,
        selectStudent,
        createStudent,
        reloadStudents,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
}
