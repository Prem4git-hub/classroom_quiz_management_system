import PageTitle from '../../components/common/PageTitle.jsx';
import ProfileForm from '../../components/profile/ProfileForm.jsx';
import PasswordForm from '../../components/profile/PasswordForm.jsx';

export default function ProfilePage() {
  return (
    <div>
      <PageTitle title="My profile" subtitle="Your details and your password." />

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="details-heading" className="rounded-xl bg-white p-6 shadow-sm">
          <h2 id="details-heading" className="mb-4 text-lg font-semibold text-slate-900">
            Account details
          </h2>
          <ProfileForm />
        </section>

        <section aria-labelledby="password-heading" className="rounded-xl bg-white p-6 shadow-sm">
          <h2 id="password-heading" className="mb-4 text-lg font-semibold text-slate-900">
            Change password
          </h2>
          <PasswordForm />
        </section>
      </div>
    </div>
  );
}