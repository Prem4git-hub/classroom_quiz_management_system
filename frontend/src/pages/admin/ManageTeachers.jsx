import UsersManager from '../../components/users/UsersManager.jsx';

export default function ManageTeachers() {
  return <UsersManager role="teacher" title="Teachers" singular="teacher" plural="teachers" />;
}