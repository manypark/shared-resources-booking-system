export interface DepartmentReader {
  existsById(departmentId: string): Promise<boolean>;
}
