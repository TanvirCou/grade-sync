import { z } from 'zod';
import { CurrentUser, requireRole, Role } from './auth';
import { ActionError, getErrorMessage } from './errors';
import { reportError } from './report-error';

export type ActionState<Data = unknown> = {
  success: boolean;
  error: boolean;
  message?: string;
  data?: Data;
};

type ActionOptions<Schema extends z.ZodTypeAny> = {
  roles: Role[];
  schema: Schema;
  data: unknown;
  isDelete?: boolean;
};

// Every server action goes through here: role check, then validation, then the
// work itself, with one place that turns failures into a readable message.
export const runAction = async <Schema extends z.ZodTypeAny, Data = void>(
  { roles, schema, data, isDelete }: ActionOptions<Schema>,
  handler: (input: z.output<Schema>, user: CurrentUser) => Promise<Data>
): Promise<ActionState<Data>> => {
  try {
    const user = await requireRole(...roles);

    const input = data instanceof FormData ? Object.fromEntries(data) : data;
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      throw new ActionError(parsed.error.issues[0].message);
    }

    const result = await handler(parsed.data, user);
    return {
      success: true,
      error: false,
      ...(result !== undefined && { data: result }),
    };
  } catch (err) {
    if (!(err instanceof ActionError)) await reportError(err);
    return {
      success: false,
      error: true,
      message: getErrorMessage(err, isDelete),
    };
  }
};

export const requireId = <T>(id: T | undefined): T => {
  if (id === undefined) throw new ActionError('Record id is missing.');
  return id;
};
