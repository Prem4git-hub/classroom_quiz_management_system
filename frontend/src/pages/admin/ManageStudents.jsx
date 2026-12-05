import UsersManager from '../../components/users/UsersManager.jsx';

export default function ManageStudents() {
  return <UsersManager role="student" title="Students" singular="student" plural="students" />;
}