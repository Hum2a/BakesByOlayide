import { act, renderHook } from '@testing-library/react';
import { useProductOptionSlider } from './useProductOptionSlider';

describe('useProductOptionSlider', () => {
  it('hides the highlight when there are no options', () => {
    const { result } = renderHook(() => useProductOptionSlider(0, 0));
    expect(result.current.sliderStyle.opacity).toBe(0);
    expect(result.current.sliderStyle.width).toBe(0);
  });

  it('measures the selected button after the track exists', () => {
    const { result } = renderHook(() => useProductOptionSlider(1, 3));
    const button = { offsetLeft: 80, offsetWidth: 48, offsetHeight: 32 };
    act(() => {
      result.current.trackRef.current = {};
      result.current.assignBtnRef(1)(button);
    });
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(result.current.sliderStyle).toEqual({
      transform: 'translateX(80px)',
      width: 48,
      height: 32,
      opacity: 1,
    });
  });

  it('clamps a selected index past the end to the last option', () => {
    const { result, rerender } = renderHook(
      ({ index }) => useProductOptionSlider(index, 2),
      { initialProps: { index: 0 } }
    );
    act(() => {
      result.current.trackRef.current = {};
      result.current.assignBtnRef(0)({ offsetLeft: 0, offsetWidth: 10, offsetHeight: 10 });
      result.current.assignBtnRef(1)({ offsetLeft: 40, offsetWidth: 20, offsetHeight: 12 });
    });
    rerender({ index: 9 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(result.current.sliderStyle.transform).toBe('translateX(40px)');
    expect(result.current.sliderStyle.width).toBe(20);
  });
});
