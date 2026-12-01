package com.example.rental.property.dto;

import java.util.List;
import org.springframework.data.domain.Page;

public record PropertyPageResponse(
    List<PropertyResponse> content,
    int page,
    int size,
    long totalElements,
    int totalPages,
    boolean first,
    boolean last) {
  public static PropertyPageResponse from(Page<PropertyResponse> result) {
    return new PropertyPageResponse(
        result.getContent(),
        result.getNumber(),
        result.getSize(),
        result.getTotalElements(),
        result.getTotalPages(),
        result.isFirst(),
        result.isLast());
  }
}
