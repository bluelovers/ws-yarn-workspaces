import { test, TestContext } from 'node:test';
import { join } from 'upath2';
import { __ROOT_WS } from "../../../../__root_ws";
import {
	_checkFindRootReturnType,
	findRootLazy,
	IAssertFindRootReturnTypeOptions,
	IFindRootReturnType,
	IFindRootReturnTypePartial,
} from '../index';
import { _sanitizationFindRootReturn } from './lib/sanitization';
import { __ROOT } from './__root';

/**
 * 測試用例結構
 * Test case structure
 */
interface ICheckFindRootReturnTypeTestCase
{
	/** 測試案例名稱 / Test case name */
	name: string;
	/** 待驗證的根目錄資料 / Root data under validation */
	rootData: IFindRootReturnTypePartial;
	/** 驗證選項 / Validation options */
	options?: IAssertFindRootReturnTypeOptions;
	/** 預期錯誤訊息；合法資料為空陣列 / Expected error messages; empty array for valid data */
	expectedErrors: string[];
}

const _testCases: ICheckFindRootReturnTypeTestCase[] = [
	{
		name: 'findRoot workspace root',
		rootData: findRootLazy({
			cwd: __ROOT_WS,
		}),
		expectedErrors: [],
	},
	{
		name: 'findRoot nested package',
		rootData: findRootLazy({
			cwd: __ROOT,
		}),
		expectedErrors: [],
	},
	{
		name: 'valid project without workspace',
		rootData: {
			cwd: '/virtual/proj',
			pkg: '/virtual/proj',
			root: '/virtual/proj',
			isRoot: true,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [],
	},
	{
		name: 'valid nested package without workspace',
		rootData: {
			cwd: '/virtual/proj/packages/a',
			pkg: '/virtual/proj/packages/a',
			root: '/virtual/proj',
			isRoot: false,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [],
	},
	{
		name: 'missing cwd',
		rootData: {
			pkg: '/virtual/proj',
			root: '/virtual/proj',
			isRoot: true,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'cwd should be a non-empty string',
		],
	},
	{
		name: 'empty root',
		rootData: {
			cwd: '/virtual/proj',
			pkg: '/virtual/proj',
			root: '',
			isRoot: false,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'root should be a non-empty string',
		],
	},
	{
		name: 'empty pkg with isPkg',
		rootData: {
			cwd: '/virtual/proj',
			pkg: '',
			root: '/virtual/proj',
			isRoot: false,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'pkg should be a non-empty string',
		],
	},
	{
		name: 'hasWorkspace true but ws empty',
		rootData: {
			cwd: '/virtual/proj',
			pkg: '/virtual/proj/packages/a',
			root: '/virtual/proj',
			ws: '',
			isRoot: false,
			hasWorkspace: true,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'ws should be a non-empty string',
		],
	},
	{
		name: 'isWorkspace true without hasWorkspace',
		rootData: {
			cwd: '/virtual/ws',
			pkg: '/virtual/ws',
			root: '/virtual/ws',
			ws: '/virtual/ws',
			isRoot: true,
			hasWorkspace: false,
			isWorkspace: true,
			isPkg: false,
		},
		expectedErrors: [
			'isWorkspace should only be true when hasWorkspace is true',
			'hasWorkspace should be true when ws is a non-empty string',
		],
	},
	{
		name: 'isWorkspace with isPkg',
		rootData: {
			cwd: '/virtual/ws',
			pkg: '/virtual/ws',
			root: '/virtual/ws',
			ws: '/virtual/ws',
			isRoot: true,
			hasWorkspace: true,
			isWorkspace: true,
			isPkg: true,
		},
		expectedErrors: [
			'isWorkspace and isPkg should be mutually exclusive',
			'isPkg and hasWorkspace should be mutually exclusive when isRoot is true',
		],
	},
	{
		name: 'isRoot with isPkg and hasWorkspace',
		rootData: {
			cwd: '/virtual/ws',
			pkg: '/virtual/ws',
			root: '/virtual/ws',
			ws: '/virtual/ws',
			isRoot: true,
			hasWorkspace: true,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'isPkg and hasWorkspace should be mutually exclusive when isRoot is true',
		],
	},
	{
		name: 'isWorkspace but pkg not same as ws',
		rootData: {
			cwd: '/virtual/ws/packages/a',
			pkg: '/virtual/ws/packages/a',
			root: '/virtual/ws/packages/a',
			ws: '/virtual/ws',
			isRoot: true,
			hasWorkspace: true,
			isWorkspace: true,
			isPkg: false,
		},
		expectedErrors: [
			'isWorkspace should only be true when pkg is same as ws',
			'isRoot with hasWorkspace should only be true when root is same as ws',
		],
	},
	{
		name: 'isRoot mismatch root and pkg',
		rootData: {
			cwd: '/virtual/proj',
			pkg: '/virtual/proj/packages/a',
			root: '/virtual/proj',
			isRoot: true,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'isRoot should match whether root is same as pkg',
		],
	},
	{
		name: 'incomplete rootData without flags',
		rootData: {
			cwd: '/virtual/proj',
			pkg: '/virtual/proj',
			root: '/virtual/proj',
		},
		expectedErrors: [
			'at least one flag should be true',
			'isRoot should match whether root is same as pkg',
		],
	},
	{
		name: 'incomplete rootData missing root',
		rootData: {
			cwd: '/virtual/proj',
			pkg: '/virtual/proj',
			isRoot: false,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'root should be a non-empty string',
		],
	},
	{
		name: 'incomplete rootData missing pkg with isPkg',
		rootData: {
			cwd: '/virtual/proj',
			root: '/virtual/proj',
			isRoot: false,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'pkg should be a non-empty string',
		],
	},
	{
		name: 'incomplete rootData missing ws with hasWorkspace',
		rootData: {
			cwd: '/virtual/proj',
			pkg: '/virtual/proj/packages/a',
			root: '/virtual/proj',
			isRoot: false,
			hasWorkspace: true,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'ws should be a non-empty string',
		],
	},
	{
		name: 'incomplete rootData empty object',
		rootData: {},
		expectedErrors: [
			'rootData should not be an empty object',
			'at least one flag should be true',
			'cwd should be a non-empty string',
			'root should be a non-empty string',
			'isRoot should match whether root is same as pkg',
		],
	},
	{
		name: 'skipValidatePath skips path relation validation',
		options: {
			skipValidatePath: true,
		},
		rootData: {
			cwd: '/virtual/ws/packages/a',
			pkg: '/virtual/ws/packages/a',
			root: '/virtual/ws/packages/a',
			ws: '/virtual/ws',
			isRoot: true,
			hasWorkspace: true,
			isWorkspace: true,
			isPkg: false,
		},
		expectedErrors: [],
	},
	{
		name: 'skipValidatePath tolerates missing paths',
		options: {
			skipValidatePath: true,
		},
		rootData: {
			hasWorkspace: false,
		},
		expectedErrors: [
			'at least one flag should be true',
		],
	},
	{
		name: 'skipValidatePath with missing flags',
		options: {
			skipValidatePath: true,
		},
		rootData: {
			cwd: '/virtual/proj',
			pkg: '/virtual/proj',
			root: '/virtual/proj',
		},
		expectedErrors: [
			'at least one flag should be true',
		],
	},
	{
		name: 'skipValidatePath rejects empty cwd',
		options: {
			skipValidatePath: true,
		},
		rootData: {
			cwd: '',
			pkg: '/virtual/proj',
			root: '/virtual/proj',
			isRoot: true,
			hasWorkspace: false,
			isWorkspace: false,
			isPkg: true,
		},
		expectedErrors: [
			'cwd should be a non-empty string',
		],
	},
];

test('checkFindRootReturnType', () =>
{
	_testCases.forEach(({ name, rootData, options, expectedErrors }) =>
	{
		test(name, (t: TestContext) =>
		{
			const { errors, rootData: actual } = _checkFindRootReturnType(rootData, options);

			/** 核心契約：錯誤訊息必須完全符合預期 */
			t.assert.deepStrictEqual(errors, expectedErrors);

			/** 快照守護整體結構（路徑已標準化） */
			t.assert.snapshot({
				errors,
				rootData: _sanitizationFindRootReturn(actual as IFindRootReturnType),
			});
		});
	});
});
