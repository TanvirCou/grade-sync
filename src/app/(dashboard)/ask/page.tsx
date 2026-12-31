import AskBox from '@/components/Insight/AskBox';
import PageHead from '@/components/ui/PageHead';
import { isAiReady } from '@/lib/ai';
import { readyQuestions } from '@/lib/ask/questions';
import type { Role } from '@/lib/auth';
import { requirePage } from '@/lib/page-access';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'GradeSync | Ask' };

const REACH: Record<Role, string> = {
  admin: 'Answers come from the records of the whole school.',
  teacher: 'Answers come from the lessons you teach and the classes you lead.',
  student: 'Answers come from your own records.',
  parent: 'Answers come from the records of your own children.',
};

const AskPage = async () => {
  const user = await requirePage('/ask(.*)');
  const staff = user.role === 'admin' || user.role === 'teacher';

  return (
    <>
      <PageHead title="Ask about school records">{REACH[user.role]}</PageHead>
      <AskBox
        aiReady={await isAiReady()}
        questions={readyQuestions(user.role).map(({ id, label }) => ({
          id,
          label,
        }))}
        example={
          staff
            ? 'Who was absent 3 days this week in class 6?'
            : 'Which subject has the best marks?'
        }
        setUpHint={
          user.role === 'admin'
            ? 'Add an AI key in Settings to ask in your own words. The ready questions work without it.'
            : 'Asking in your own words is not turned on yet. The ready questions work now.'
        }
      />
    </>
  );
};

export default AskPage;
