import { ConnectorConfig, DataConnect, OperationOptions, ExecuteOperationResponse } from 'firebase-admin/data-connect';

export const connectorConfig: ConnectorConfig;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;


export interface ApplicationPlan_Key {
  id: UUIDString;
  __typename?: 'ApplicationPlan_Key';
}

export interface Application_Key {
  id: UUIDString;
  __typename?: 'Application_Key';
}

export interface CreateApplicationData {
  application_insert: Application_Key;
}

export interface CreateApplicationPlanData {
  applicationPlan_insert: ApplicationPlan_Key;
}

export interface CreateApplicationPlanVariables {
  id: UUIDString;
  applicationId: UUIDString;
  planData: string;
  createdAt: TimestampString;
  updatedAt: TimestampString;
}

export interface CreateApplicationVariables {
  id: UUIDString;
  userId: UUIDString;
  pageUrl?: string | null;
  pageTitle?: string | null;
  status: string;
  createdAt: TimestampString;
  updatedAt: TimestampString;
}

export interface CreateEventData {
  event_insert: Event_Key;
}

export interface CreateEventVariables {
  id: UUIDString;
  userId?: UUIDString | null;
  applicationId?: UUIDString | null;
  eventType: string;
  timestamp: number;
  payload?: string | null;
  createdAt: TimestampString;
}

export interface CreateResumeData {
  resume_insert: Resume_Key;
}

export interface CreateResumeVariables {
  id: UUIDString;
  profileId: UUIDString;
  fileName: string;
  fileSize?: number | null;
  mimeType?: string | null;
  storageKey?: string | null;
  resumeData?: string | null;
  createdAt: TimestampString;
}

export interface CreateUserData {
  user_insert: User_Key;
}

export interface CreateUserVariables {
  id: UUIDString;
  email: string;
  passwordHash?: string | null;
  createdAt: TimestampString;
  updatedAt: TimestampString;
}

export interface Event_Key {
  id: UUIDString;
  __typename?: 'Event_Key';
}

export interface GetApplicationEventsData {
  events: ({
    id: UUIDString;
    eventType: string;
    timestamp: number;
    payload?: string | null;
    createdAt: TimestampString;
    user?: {
      id: UUIDString;
      email: string;
    } & User_Key;
  } & Event_Key)[];
}

export interface GetApplicationEventsVariables {
  applicationId: UUIDString;
}

export interface GetResumesByProfileData {
  resumes: ({
    id: UUIDString;
    fileName: string;
    fileSize?: number | null;
    mimeType?: string | null;
    storageKey?: string | null;
    createdAt: TimestampString;
    profile: {
      id: UUIDString;
      status: string;
    } & Profile_Key;
  } & Resume_Key)[];
}

export interface GetResumesByProfileVariables {
  profileId: UUIDString;
}

export interface GetUserApplicationsData {
  applications: ({
    id: UUIDString;
    pageUrl?: string | null;
    pageTitle?: string | null;
    status: string;
    createdAt: TimestampString;
    updatedAt: TimestampString;
    plan?: {
      id: UUIDString;
      planData: string;
      createdAt: TimestampString;
    } & ApplicationPlan_Key;
  } & Application_Key)[];
}

export interface GetUserApplicationsVariables {
  userId: UUIDString;
}

export interface GetUserWithProfileData {
  user?: {
    id: UUIDString;
    email: string;
    createdAt: TimestampString;
    profile?: {
      id: UUIDString;
      status: string;
      profileData: string;
      createdAt: TimestampString;
    } & Profile_Key;
  } & User_Key;
}

export interface GetUserWithProfileVariables {
  userId: UUIDString;
}

export interface Profile_Key {
  id: UUIDString;
  __typename?: 'Profile_Key';
}

export interface Resume_Key {
  id: UUIDString;
  __typename?: 'Resume_Key';
}

export interface Session_Key {
  id: UUIDString;
  __typename?: 'Session_Key';
}

export interface UpsertProfileData {
  profile_insert: Profile_Key;
}

export interface UpsertProfileVariables {
  id: UUIDString;
  userId: UUIDString;
  profileData: string;
  status: string;
  createdAt: TimestampString;
  updatedAt: TimestampString;
}

export interface User_Key {
  id: UUIDString;
  __typename?: 'User_Key';
}

/** Generated Node Admin SDK operation action function for the 'CreateUser' Mutation. Allow users to execute without passing in DataConnect. */
export function createUser(dc: DataConnect, vars: CreateUserVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateUserData>>;
/** Generated Node Admin SDK operation action function for the 'CreateUser' Mutation. Allow users to pass in custom DataConnect instances. */
export function createUser(vars: CreateUserVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateUserData>>;

/** Generated Node Admin SDK operation action function for the 'GetUserWithProfile' Query. Allow users to execute without passing in DataConnect. */
export function getUserWithProfile(dc: DataConnect, vars: GetUserWithProfileVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetUserWithProfileData>>;
/** Generated Node Admin SDK operation action function for the 'GetUserWithProfile' Query. Allow users to pass in custom DataConnect instances. */
export function getUserWithProfile(vars: GetUserWithProfileVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetUserWithProfileData>>;

/** Generated Node Admin SDK operation action function for the 'UpsertProfile' Mutation. Allow users to execute without passing in DataConnect. */
export function upsertProfile(dc: DataConnect, vars: UpsertProfileVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpsertProfileData>>;
/** Generated Node Admin SDK operation action function for the 'UpsertProfile' Mutation. Allow users to pass in custom DataConnect instances. */
export function upsertProfile(vars: UpsertProfileVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpsertProfileData>>;

/** Generated Node Admin SDK operation action function for the 'CreateResume' Mutation. Allow users to execute without passing in DataConnect. */
export function createResume(dc: DataConnect, vars: CreateResumeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateResumeData>>;
/** Generated Node Admin SDK operation action function for the 'CreateResume' Mutation. Allow users to pass in custom DataConnect instances. */
export function createResume(vars: CreateResumeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateResumeData>>;

/** Generated Node Admin SDK operation action function for the 'GetResumesByProfile' Query. Allow users to execute without passing in DataConnect. */
export function getResumesByProfile(dc: DataConnect, vars: GetResumesByProfileVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetResumesByProfileData>>;
/** Generated Node Admin SDK operation action function for the 'GetResumesByProfile' Query. Allow users to pass in custom DataConnect instances. */
export function getResumesByProfile(vars: GetResumesByProfileVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetResumesByProfileData>>;

/** Generated Node Admin SDK operation action function for the 'CreateApplication' Mutation. Allow users to execute without passing in DataConnect. */
export function createApplication(dc: DataConnect, vars: CreateApplicationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateApplicationData>>;
/** Generated Node Admin SDK operation action function for the 'CreateApplication' Mutation. Allow users to pass in custom DataConnect instances. */
export function createApplication(vars: CreateApplicationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateApplicationData>>;

/** Generated Node Admin SDK operation action function for the 'GetUserApplications' Query. Allow users to execute without passing in DataConnect. */
export function getUserApplications(dc: DataConnect, vars: GetUserApplicationsVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetUserApplicationsData>>;
/** Generated Node Admin SDK operation action function for the 'GetUserApplications' Query. Allow users to pass in custom DataConnect instances. */
export function getUserApplications(vars: GetUserApplicationsVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetUserApplicationsData>>;

/** Generated Node Admin SDK operation action function for the 'CreateApplicationPlan' Mutation. Allow users to execute without passing in DataConnect. */
export function createApplicationPlan(dc: DataConnect, vars: CreateApplicationPlanVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateApplicationPlanData>>;
/** Generated Node Admin SDK operation action function for the 'CreateApplicationPlan' Mutation. Allow users to pass in custom DataConnect instances. */
export function createApplicationPlan(vars: CreateApplicationPlanVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateApplicationPlanData>>;

/** Generated Node Admin SDK operation action function for the 'CreateEvent' Mutation. Allow users to execute without passing in DataConnect. */
export function createEvent(dc: DataConnect, vars: CreateEventVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateEventData>>;
/** Generated Node Admin SDK operation action function for the 'CreateEvent' Mutation. Allow users to pass in custom DataConnect instances. */
export function createEvent(vars: CreateEventVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateEventData>>;

/** Generated Node Admin SDK operation action function for the 'GetApplicationEvents' Query. Allow users to execute without passing in DataConnect. */
export function getApplicationEvents(dc: DataConnect, vars: GetApplicationEventsVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetApplicationEventsData>>;
/** Generated Node Admin SDK operation action function for the 'GetApplicationEvents' Query. Allow users to pass in custom DataConnect instances. */
export function getApplicationEvents(vars: GetApplicationEventsVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetApplicationEventsData>>;

