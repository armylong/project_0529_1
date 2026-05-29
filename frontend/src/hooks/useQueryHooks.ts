import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  departmentApi, 
  budgetSubjectApi, 
  budgetLimitApi, 
  budgetTransactionApi, 
  warningApi,
  exportApi
} from '@/services/api';
import { BudgetLimitCreate, OccupyRequest } from '@/types';

export const useDepartments = () => {
  return useQuery({
    queryKey: ['departments'],
    queryFn: departmentApi.getAll,
  });
};

export const useBudgetSubjects = () => {
  return useQuery({
    queryKey: ['budgetSubjects'],
    queryFn: budgetSubjectApi.getAll,
  });
};

export const useBudgetBalances = (departmentId?: number, subjectId?: number) => {
  return useQuery({
    queryKey: ['budgetBalances', departmentId, subjectId],
    queryFn: () => budgetLimitApi.getBalances(departmentId, subjectId),
  });
};

export const useTransactions = (departmentId?: number, subjectId?: number) => {
  return useQuery({
    queryKey: ['transactions', departmentId, subjectId],
    queryFn: () => budgetTransactionApi.getAll(departmentId, subjectId),
  });
};

export const useWarnings = (status?: string, departmentId?: number, subjectId?: number) => {
  return useQuery({
    queryKey: ['warnings', status, departmentId, subjectId],
    queryFn: () => warningApi.getAll(status, departmentId, subjectId),
  });
};

export const useCreateBudgetLimit = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: BudgetLimitCreate) => budgetLimitApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgetBalances'] });
      queryClient.invalidateQueries({ queryKey: ['budgetLimits'] });
    },
  });
};

export const useOccupyBudget = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: OccupyRequest) => budgetTransactionApi.occupy(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['budgetBalances'] });
    },
  });
};

export const useCancelTransaction = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (transactionId: number) => budgetTransactionApi.cancel(transactionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['budgetBalances'] });
    },
  });
};

export const useScanWarnings = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: () => warningApi.scan(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warnings'] });
    },
  });
};

export const useAcknowledgeWarning = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (warningId: number) => warningApi.acknowledge(warningId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warnings'] });
    },
  });
};

export const useResolveWarning = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (warningId: number) => warningApi.resolve(warningId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warnings'] });
    },
  });
};

export const useExportCSV = () => {
  return useMutation({
    mutationFn: () => exportApi.exportCSV(),
  });
};
