import { defineParams } from '@sveltejs/kit/params';
import { isUsername } from '#lib/usernames.ts';

export const params = defineParams({
  username: (param) => (isUsername(param) ? param : undefined),
});
