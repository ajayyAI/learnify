/**
 * Error message templates
 */
export const ERROR_MESSAGES = {
  COURSE_NOT_FOUND: "Course with ID '%s' not found",
  USER_NOT_FOUND: "User with ID '%s' not found",
  INSTRUCTOR_NOT_ASSIGNED:
    "Instructor with ID '%s' is not assigned to course with ID '%s'",
  INSTRUCTOR_ALREADY_ASSIGNED:
    "Instructor with ID '%s' is already assigned to course with ID '%s'",
  INSTRUCTOR_INVITE_NOT_FOUND:
    "Invite for instructor '%s' not found on course '%s'",
  INSTRUCTOR_ALREADY_ACCEPTED:
    "Instructor '%s' has already accepted the invite on course '%s'",
} as const;
